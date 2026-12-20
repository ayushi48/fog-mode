// ─────────────────────────────────────────────────────────────
// LIVE DATA: real fog forecast (Open-Meteo) + real train delays (RailRadar).
// Both are optional extras on top of the sample data:
//   - If a call fails, is slow, or finds nothing, the trip keeps using the sample feed / sample forecast.
//   - Nothing here decides risk. It only adds reports to trip.feeds and saves trip.weather.
//     riskEngine.js and alertPolicy.js read those exactly as before.
// ─────────────────────────────────────────────────────────────
import { config } from '../config.js';
import { STATIONS, stationByCode } from '../data/stations.js';
import { trainByNo } from '../data/trains.js';
import { MIN } from './time.js';

const TIMEOUT_MS = 4000; // weather
const TRAIN_TIMEOUT_MS = 10000; // RailRadar can be slow on the first ask for a train
const WEATHER_EVERY = 30 * MIN; // fog forecast changes slowly
const TRAIN_EVERY = 15 * MIN; // RailRadar free plan = 500 requests a month, so ask rarely
const TRAIN_RETRY_AFTER_FAIL = 60 * MIN; // only when RailRadar says the train is unknown / not running today
const MAX_REPORTS = 20;

// Small in-memory caches. In AWS they live as long as the Lambda stays warm; that is fine,
// the trip itself also remembers when it last asked (trip.weather.at, feed.liveCheckedAt).
const geoCache = new Map(); // station text -> { lat, lon, name } | null
const weatherCache = new Map(); // "lat,lon" -> { at, hours }
const trainCache = new Map(); // trainNo -> { at, data | null }

async function getJson(url, headers = {}, timeoutMs = TIMEOUT_MS) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: ctl.signal });
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body };
  } finally {
    clearTimeout(timer);
  }
}

// ---------- Fog: Open-Meteo (free, no key, non-commercial use) ----------

const cleanName = (n) => String(n).replace(/\b(Jn|Junction|Central|Cantt|Terminal|Terminus|City|Railway Station|Station)\b\.?/gi, '').replace(/\s+/g, ' ').trim();

async function locate(stationText) {
  const known = stationByCode(stationText);
  if (known?.lat) return { lat: known.lat, lon: known.lon, name: known.code }; // code, so the app can show the Hindi name
  const q = cleanName(stationText);
  if (!q) return null;
  if (geoCache.has(q)) return geoCache.get(q);
  const { status, body } = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&countryCode=IN&language=en`);
  const g = status === 200 ? body.results?.[0] : null;
  const place = g ? { lat: g.latitude, lon: g.longitude, name: known?.code || stationText } : null;
  geoCache.set(q, place);
  return place;
}

async function hourlyForecast(place, now) {
  const key = `${place.lat.toFixed(2)},${place.lon.toFixed(2)}`;
  const hit = weatherCache.get(key);
  if (hit && now - hit.at < WEATHER_EVERY) return hit.hours;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&hourly=visibility,weather_code&forecast_days=2&timeformat=unixtime`;
  const { status, body } = await getJson(url);
  if (status !== 200 || !body.hourly?.time) throw new Error(`Open-Meteo answered ${status}`);
  const hours = body.hourly.time.map((t, i) => ({ at: t * 1000, vis: body.hourly.visibility?.[i], code: body.hourly.weather_code?.[i] }));
  weatherCache.set(key, { at: now, hours });
  return hours;
}

// Turn visibility (metres) and the weather code (45/48 = fog) into the same levels the app already uses.
export function fogLevelFrom(visM, code) {
  if (visM == null) return code === 45 || code === 48 ? 'moderate' : 'clear';
  if (visM < 200) return 'dense';
  if (visM < 1000 || code === 45 || code === 48) return 'moderate';
  return 'clear';
}

// Worst visibility at the start and change stations, from now until Train 1 arrives (at least 3 hours ahead).
export async function refreshWeather(trip, now) {
  if (!config.liveWeather) return;
  if (trip.weather?.at && now - trip.weather.at < WEATHER_EVERY) return;
  const until = Math.max(trip.leg1.schedArr, now + 3 * 60 * MIN);
  let worst = null;
  for (const st of [trip.leg1.from, trip.leg1.to]) {
    const place = await locate(st);
    if (!place) continue;
    const hours = await hourlyForecast(place, now);
    for (const h of hours) {
      if (h.at + 60 * MIN < now || h.at > until || h.vis == null) continue;
      if (!worst || h.vis < worst.visibilityM) worst = { visibilityM: Math.round(h.vis), code: h.code, station: place.name, hourAt: h.at };
    }
  }
  if (!worst) return; // no data: keep the old weather (or the sample forecast)
  trip.weather = { at: now, source: 'open-meteo', level: fogLevelFrom(worst.visibilityM, worst.code), ...worst };
}

// ---------- Trains: RailRadar (needs RAILRADAR_API_KEY) ----------

// Only real train numbers the person typed. Sample-timetable trains and demo trips stay on the sample feed,
// so they never use up the small free quota.
export function wantsLiveTrain(trip, leg) {
  if (!config.railRadarKey || trip.isDemo) return false;
  const no = String(trip[leg].trainNo || '').trim();
  return /^\d{5}$/.test(no) && !trainByNo(no);
}

// Ask only while the train is actually running (from 30 min before it leaves until 60 min after it arrives).
function inWindow(leg, now) {
  const end = (leg.schedArr || leg.schedDep + 6 * 60 * MIN) + 60 * MIN;
  return now >= leg.schedDep - 30 * MIN && now <= end;
}

async function liveStatus(trainNo, now) {
  const hit = trainCache.get(trainNo);
  if (hit && now - hit.at < TRAIN_EVERY) return hit.data;
  const { status, body } = await getJson(`https://api.railradar.in/v1/trains/${encodeURIComponent(trainNo)}/live`, { Authorization: `Bearer ${config.railRadarKey}` }, TRAIN_TIMEOUT_MS);
  const data = status === 200 && body?.data ? body.data : null;
  trainCache.set(trainNo, { at: now, data, status });
  if (!data) {
    const err = new Error(`RailRadar answered ${status}${body?.error?.code ? ` (${body.error.code})` : ''}`);
    err.status = status;
    throw err;
  }
  return data;
}

// Adds a real report to the leg's feed. Returns true if this leg is on live data now.
async function refreshLeg(trip, legKey, stationCode, now) {
  const feed = trip.feeds[legKey];
  const leg = trip[legKey];
  if (feed.mode !== 'auto' || feed.paused) return false; // the Fog Simulator is in charge
  if (!wantsLiveTrain(trip, legKey)) return false;
  if (!inWindow(leg, now)) return feed.source === 'live';
  const wait = feed.liveUnknown ? TRAIN_RETRY_AFTER_FAIL : TRAIN_EVERY;
  if (feed.liveCheckedAt && now - feed.liveCheckedAt < wait) return feed.source === 'live';

  feed.liveCheckedAt = now;
  try {
    const d = await liveStatus(String(leg.trainNo).trim(), now);
    const delay = Number(d.currentLocation?.delayMinutes ?? d.delayMinutes);
    const at = Date.parse(d.lastUpdatedAt) || now;
    if (Number.isFinite(delay)) {
      const last = feed.reports[feed.reports.length - 1];
      if (!last || last.at !== at) {
        feed.reports.push({ at: Math.min(at, now), delayMin: Math.max(0, Math.round(delay)), live: true });
        if (feed.reports.length > MAX_REPORTS) feed.reports.splice(0, feed.reports.length - MAX_REPORTS);
      }
    }
    const stop = d.route?.find?.((r) => r.stationCode === stationCode);
    if (stop?.platform && /^\d+$/.test(String(stop.platform))) feed.platform = Number(stop.platform);
    feed.source = 'live';
    feed.liveFailedAt = null;
    feed.liveUnknown = false;
    return true;
  } catch (e) {
    console.warn(`[live] train ${leg.trainNo}:`, e.message);
    feed.liveFailedAt = now;
    feed.liveUnknown = [404, 422].includes(e.status); // slow or busy: try again in 15 min
    feed.source = 'sample';
    return false;
  }
}

// Called before every check. Never throws: live data is a bonus, not a requirement.
// Returns which legs are on live data, so the sample feed does not overwrite them.
export async function refreshLive(trip, now) {
  const live = { leg1: false, leg2: false };
  try {
    await refreshWeather(trip, now);
  } catch (e) {
    console.warn('[live] weather:', e.message);
  }
  try {
    live.leg1 = await refreshLeg(trip, 'leg1', trip.leg1.to, now);
    live.leg2 = await refreshLeg(trip, 'leg2', trip.leg2.from || trip.leg1.to, now);
  } catch (e) {
    console.warn('[live] trains:', e.message);
  }
  return live;
}

// ---------- Real trains between two stations: RailRadar (for the New trip form) ----------

const LIST_EVERY = 6 * 60 * MIN; // timetables rarely change: remember each route for 6 hours
const listCache = new Map(); // "FROM|TO|date" -> { at, result }
const codeCache = new Map(); // typed station text -> { code, name } | null

const rr = (path) => getJson(`https://api.railradar.in/v1${path}`, { Authorization: `Bearer ${config.railRadarKey}` }, TRAIN_TIMEOUT_MS);

// Station text from the form -> real station code. Our own list already uses real codes.
async function stationCode(text) {
  const s = String(text || '').trim();
  if (!s) return null;
  const known = stationByCode(s) || STATIONS.find((x) => x.name.toLowerCase() === s.toLowerCase());
  if (known) return { code: known.code, name: known.name };
  if (codeCache.has(s.toLowerCase())) return codeCache.get(s.toLowerCase());
  const { status, body } = await rr(`/lookup/search/stations?q=${encodeURIComponent(cleanName(s) || s)}&limit=1`);
  const hit = status === 200 && Array.isArray(body?.data) ? body.data[0] : null;
  const found = hit ? { code: hit.code, name: hit.name } : null;
  codeCache.set(s.toLowerCase(), found);
  return found;
}

// Returns { source, from, to, trains: [{ no, name, type, dep, arr, arrDays, durationMin, runDays }] }.
// source: 'railradar' | 'off' (no key) | 'error'. Never throws.
export async function realTrainsBetween(fromText, toText, date) {
  if (!config.railRadarKey) return { source: 'off', trains: [] };
  try {
    const [from, to] = [await stationCode(fromText), await stationCode(toText)];
    if (!from || !to) return { source: 'railradar', trains: [], unknownStation: !from ? fromText : toText };
    const day = /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? date : '';
    const key = `${from.code}|${to.code}|${day}`;
    const hit = listCache.get(key);
    if (hit && Date.now() - hit.at < LIST_EVERY) return hit.result;
    const { status, body } = await rr(`/trains/between/${encodeURIComponent(from.code)}/${encodeURIComponent(to.code)}${day ? `?date=${day}` : ''}`);
    if (status !== 200) return { source: 'error', trains: [], status };
    const trains = (body?.data?.trains || [])
      .filter((x) => x?.train?.number && x?.from?.departure && x?.to?.arrival)
      .map((x) => ({
        no: String(x.train.number),
        name: x.train.name || '',
        type: x.train.type || '',
        dep: x.from.departure,
        arr: x.to.arrival,
        arrDays: Math.max(0, (Number(x.to.day) || 1) - (Number(x.from.day) || 1)), // 1 = arrives the next day
        durationMin: Number(x.duration) || null,
        runDays: x.train.runDays || [],
      }))
      .sort((a, b) => a.dep.localeCompare(b.dep));
    const result = { source: 'railradar', from, to, trains };
    listCache.set(key, { at: Date.now(), result });
    return result;
  } catch (e) {
    console.warn('[live] trains between:', e.message);
    return { source: 'error', trains: [] };
  }
}
