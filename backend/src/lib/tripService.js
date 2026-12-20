// Trip logic that ties everything together: create, check, alert, view.
import { randomUUID, randomBytes } from 'node:crypto';
import { store } from '../store/index.js';
import { notifier } from '../notify/index.js';
import { evaluate } from './riskEngine.js';
import { decide, initialAlertState } from './alertPolicy.js';
import { initFeeds, driftFeeds } from './feed.js';
import { fogAdvisory } from './fog.js';
import { refreshLive } from './live.js';
import { findNextTrains } from './nextTrains.js';
import { alertMessage, familyMessage } from './messages.js';
import { trainByNo, trainsBetween } from '../data/trains.js';
import { STATIONS, stationName } from '../data/stations.js';
import { MIN } from './time.js';

const MAX_EVENTS = 60;
const MAX_ALERTS = 30;

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function addEvent(trip, ev) {
  trip.events = [...(trip.events || []), { id: randomUUID(), ...ev }].slice(-MAX_EVENTS);
}

function slimEval(ev) {
  const { reasons, ...rest } = ev;
  return { ...rest, reasons };
}

function nextTrainsFor(trip, ev) {
  return findNextTrains({
    from: trip.leg2.from,
    to: trip.leg2.to,
    afterMs: ev.expectedArr + ev.transfer.min * MIN,
    excludeNo: trip.leg2.trainNo,
    limit: 3,
  });
}

function goNowAt(trip) {
  return trip.travelToStationMin ? trip.leg1.schedDep - (Number(trip.travelToStationMin) + 10) * MIN : null;
}

async function deliver(trip, a, ev, next, fog, now) {
  const ctx = { trip, ev, next, fog };
  const en = alertMessage(a, ctx, 'en'); // SNS email subjects must be plain ASCII
  const hi = alertMessage(a, ctx, 'hi');
  const msg = trip.lang === 'hi' ? hi : en; // email/SMS language chosen for this trip
  const channels = ['in-app'];

  if (a.type !== 'started') {
    const sent = await notifier.send({ email: trip.contact?.email, phone: trip.contact?.phone, subject: en.title, text: msg.body });
    channels.push(...sent);

    const familyTypes = ['worse', 'better'];
    if (familyTypes.includes(a.type) && (trip.family?.email || trip.family?.phone)) {
      const text = familyMessage(ctx, trip.lang);
      const famSent = await notifier.send({ email: trip.family.email, phone: trip.family.phone, subject: `Fog Mode: ${trip.userName || 'trip'} update`, text });
      if (famSent.length) channels.push(`family-${famSent.join('+')}`);
    }
  }

  trip.alerts = [{ id: randomUUID(), at: now, type: a.type, level: a.level, title: msg.title, body: msg.body, text: { en, hi }, read: false, channels }, ...(trip.alerts || [])].slice(0, MAX_ALERTS);
  addEvent(trip, { at: now, kind: 'alert', type: a.type, level: a.level, title: msg.title, titles: { en: en.title, hi: hi.title }, channels, why: a.why || null });
}

// Run one check on a trip. Called by EventBridge (checker) and by the simulator.
export async function processTrip(trip, now, { drift = true } = {}) {
  if (trip.status !== 'active') return trip;
  const live = await refreshLive(trip, now); // real fog forecast + real train delays, when available
  const fog = fogAdvisory(trip, now);
  if (drift) driftFeeds(trip, now, fog.level, live);

  const ev = evaluate(trip, now);
  if (ev.phase === 'over') {
    trip.status = 'done';
    trip.outcome = ev.bestSlackMin >= 0 ? 'made' : 'missed';
    addEvent(trip, { at: now, kind: 'done', level: ev.level, outcome: trip.outcome });
    trip.lastEval = slimEval(ev);
    trip.updatedAt = now;
    return trip;
  }

  const { alerts, state, notes } = decide(trip.alertState, ev, {
    now,
    fog,
    goNowAt: goNowAt(trip),
    leg1Dep: trip.leg1.schedDep,
    platform2: trip.feeds.leg2.platform,
  });

  if (trip.lastEval?.level !== ev.level) {
    addEvent(trip, { at: now, kind: 'level', level: ev.level, reasons: ev.reasons, confidence: ev.confidence });
  }
  for (const n of notes) addEvent(trip, { at: now, kind: 'note', key: n.key, params: n.params, reasons: ev.reasons });

  trip.alertState = state;
  const next = nextTrainsFor(trip, ev)[0] || null;
  for (const a of alerts) await deliver(trip, a, ev, next, fog, now);

  trip.lastEval = slimEval(ev);
  trip.lastCheckedAt = now;
  trip.updatedAt = now;
  return trip;
}

export function buildView(trip, now) {
  const ev = trip.status === 'active' ? evaluate(trip, now) : trip.lastEval;
  const { userId, alertState, ...rest } = trip;
  return {
    trip: { ...rest, pendingLevel: alertState?.pending?.level || null },
    eval: ev,
    fog: fogAdvisory(trip, now),
    nextTrains: ev ? nextTrainsFor(trip, ev) : [],
    goNow: goNowAt(trip) ? { leaveBy: goNowAt(trip), travelMin: Number(trip.travelToStationMin) } : null,
    serverNow: now,
  };
}

export function buildShareView(trip, now) {
  const v = buildView(trip, now);
  const ev = v.eval;
  return {
    firstName: (trip.userName || 'Traveller').split(' ')[0],
    status: trip.status,
    outcome: trip.outcome || null,
    leg1: { trainNo: trip.leg1.trainNo, trainName: trip.leg1.trainName, from: trip.leg1.from, to: trip.leg1.to, schedArr: trip.leg1.schedArr },
    leg2: { trainNo: trip.leg2.trainNo, trainName: trip.leg2.trainName, to: trip.leg2.to, schedDep: trip.leg2.schedDep, schedArr: trip.leg2.schedArr || null },
    eval: ev ? { level: ev.level, observedDelay: ev.observedDelay, expectedArr: ev.expectedArr, gapMin: ev.gapMin, need: ev.transfer.min, ageMin: ev.ageMin, uncertain: ev.uncertain } : null,
    nextTrain: v.nextTrains[0] || null,
    serverNow: now,
  };
}

function cleanPhone(p) {
  if (!p) return null;
  const s = String(p).replace(/[^\d+]/g, '');
  if (!s) return null;
  if (s.startsWith('+')) return s;
  if (s.length === 10) return `+91${s}`;
  return `+${s}`;
}

function validLeg(leg, name) {
  if (!leg) throw new HttpError(400, `${name} is missing`);
  const label = { trainNo: 'train number', from: 'start station', to: 'end station', schedDep: 'departure time' };
  for (const f of ['trainNo', 'from', 'to', 'schedDep']) {
    if (!leg[f]) throw new HttpError(400, `${name}: please add the ${label[f]}`);
  }
  for (const f of ['from', 'to']) {
    leg[f] = String(leg[f]).trim().replace(/\s+/g, ' ');
    if (!leg[f] || leg[f].length > 60) throw new HttpError(400, `${name}: please check the ${label[f]}`);
  }
}

export async function createTrip(user, input, now, { seedFeeds } = {}) {
  validLeg(input.leg1, 'Train 1');
  validLeg(input.leg2, 'Train 2');
  if (!input.leg1.schedArr) throw new HttpError(400, 'Train 1: arrival time is required');
  const leg1 = { ...input.leg1, schedDep: Number(input.leg1.schedDep), schedArr: Number(input.leg1.schedArr) };
  const leg2 = { ...input.leg2, from: input.leg2.from || leg1.to, schedDep: Number(input.leg2.schedDep), schedArr: input.leg2.schedArr ? Number(input.leg2.schedArr) : null };
  if (leg1.schedArr <= leg1.schedDep) throw new HttpError(400, 'Train 1 must arrive after it leaves');
  if (leg2.schedDep <= leg1.schedArr) throw new HttpError(400, 'Train 2 must leave after Train 1 arrives');
  if (leg2.schedDep < now) throw new HttpError(400, 'Train 2 has already left. Pick a future trip.');
  leg1.trainName = leg1.trainName || trainByNo(leg1.trainNo)?.name || '';
  leg2.trainName = leg2.trainName || trainByNo(leg2.trainNo)?.name || '';

  const trip = {
    id: randomUUID(),
    userId: user.sub,
    userName: user.name || user.email?.split('@')[0] || 'Traveller',
    shareId: randomBytes(6).toString('base64url'),
    title: input.title || `${stationName(leg1.from)} → ${stationName(leg2.to)} via ${stationName(leg1.to)}`,
    createdAt: now,
    status: 'active',
    leg1,
    leg2,
    transfer: { mode: ['auto', 'same', 'bridge', 'assist'].includes(input.transfer?.mode) ? input.transfer.mode : 'auto' },
    travelToStationMin: input.travelToStationMin ? Number(input.travelToStationMin) : null,
    contact: { email: input.contact?.email?.trim() || null, phone: cleanPhone(input.contact?.phone) },
    family: input.family?.name || input.family?.email || input.family?.phone
      ? { name: input.family.name?.trim() || 'Family', email: input.family.email?.trim() || null, phone: cleanPhone(input.family.phone) }
      : null,
    lang: input.lang === 'hi' ? 'hi' : 'en',
    fogOverride: null,
    feeds: seedFeeds || initFeeds(now),
    alertState: initialAlertState(),
    events: [],
    alerts: [],
    isDemo: Boolean(input.isDemo),
    expiresAt: Math.floor((leg2.schedDep + 2 * 86_400_000) / 1000), // DynamoDB TTL (seconds)
  };
  addEvent(trip, { at: now, kind: 'created' });

  if (trip.contact.email) {
    try {
      trip.emailStatus = (await notifier.ensureEmail(trip.contact.email)).status;
    } catch (e) {
      console.warn('[trip] email subscribe failed', e.message);
      trip.emailStatus = 'error';
    }
  }
  if (trip.family?.email) {
    try {
      await notifier.ensureEmail(trip.family.email);
    } catch {
      /* ignore */
    }
  }

  await processTrip(trip, now, { drift: false });
  await store.putTrip(trip);
  await store.putShare(trip.shareId, trip.userId, trip.id);
  return trip;
}

// Fresh demo trips, timed around "now", so judges always see a live story.
export async function resetDemo(user, now) {
  for (const t of await store.listTrips(user.sub)) await store.deleteTrip(user.sub, t.id);

  const created = [];
  const r = (mins) => Math.round(mins) * MIN;

  // Trip A: Delhi -> Patna via Kanpur. Starts SAFE. Use the simulator to break it.
  const a2 = findNextTrains({ from: 'CNB', to: 'PNBE', afterMs: now + r(60), limit: 1 })[0];
  const a1 = trainsBetween('NDLS', 'CNB')[3];
  if (a2) {
    const arr1 = a2.dep - r(25);
    created.push(await createTrip(user, {
      isDemo: true,
      leg1: { trainNo: a1.no, trainName: a1.name, from: 'NDLS', to: 'CNB', schedDep: arr1 - r(290), schedArr: arr1 },
      leg2: { trainNo: a2.no, trainName: a2.name, from: 'CNB', to: 'PNBE', schedDep: a2.dep, schedArr: a2.arr },
      transfer: { mode: 'auto' },
      family: { name: 'Papa' },
      lang: 'en',
    }, now, {
      seedFeeds: {
        leg1: { reports: [{ at: now - r(25), delayMin: 4 }, { at: now - r(15), delayMin: 4 }, { at: now - r(5), delayMin: 5 }], platform: 2, mode: 'manual', paused: false },
        leg2: { reports: [{ at: now - r(6), delayMin: 0 }], platform: 5, mode: 'manual', paused: false },
      },
    }));
  }

  // Trip B: Delhi -> Gorakhpur via Lucknow, travelling with an elderly parent. Tight.
  const b2 = findNextTrains({ from: 'LKO', to: 'GKP', afterMs: now + r(140), limit: 1 })[0];
  const b1 = trainsBetween('NDLS', 'LKO')[2];
  if (b2) {
    const arr1 = b2.dep - r(30);
    created.push(await createTrip(user, {
      isDemo: true,
      leg1: { trainNo: b1.no, trainName: b1.name, from: 'NDLS', to: 'LKO', schedDep: arr1 - r(380), schedArr: arr1 },
      leg2: { trainNo: b2.no, trainName: b2.name, from: 'LKO', to: 'GKP', schedDep: b2.dep, schedArr: b2.arr },
      transfer: { mode: 'assist' },
      family: { name: 'Didi' },
      lang: 'hi',
    }, now, {
      seedFeeds: {
        leg1: { reports: [{ at: now - r(26), delayMin: 5 }, { at: now - r(16), delayMin: 6 }, { at: now - r(6), delayMin: 7 }], platform: 1, mode: 'auto', paused: false },
        leg2: { reports: [{ at: now - r(8), delayMin: 0 }], platform: 4, mode: 'auto', paused: false },
      },
    }));
  }

  // Trip C: Delhi -> Prayagraj via Kanpur, leaving soon (shows "Go Now").
  const c1 = { no: 'DEMO1', name: 'Kohra Express' };
  const c1Dep = now + r(50);
  const c1Arr = c1Dep + r(290);
  const c2 = findNextTrains({ from: 'CNB', to: 'PRYJ', afterMs: c1Arr + r(30), limit: 1 })[0];
  if (c2) {
    created.push(await createTrip(user, {
      isDemo: true,
      leg1: { trainNo: c1.no, trainName: c1.name, from: 'NDLS', to: 'CNB', schedDep: c1Dep, schedArr: c1Arr },
      leg2: { trainNo: c2.no, trainName: c2.name, from: 'CNB', to: 'PRYJ', schedDep: c2.dep, schedArr: c2.arr },
      transfer: { mode: 'bridge' },
      travelToStationMin: 30,
      lang: 'en',
    }, now, { seedFeeds: initFeeds(now, { delay1: 0, platform1: 3, platform2: 6 }) }));
  }

  return created;
}

export function stationsList() {
  return STATIONS;
}
