// Tiny router shared by AWS Lambda (handlers/api.js) and the local Express server.
import { config } from '../config.js';
import { store } from '../store/index.js';
import { STATIONS } from '../data/stations.js';
import { trainsBetween } from '../data/trains.js';
import { realTrainsBetween } from '../lib/live.js';
import { createTrip, processTrip, buildView, buildShareView, resetDemo, HttpError } from '../lib/tripService.js';
import { simulate } from '../lib/feed.js';
import { getAdvice } from '../lib/advice.js';
import { evaluate } from '../lib/riskEngine.js';
import { findNextTrains } from '../lib/nextTrains.js';
import { MIN } from '../lib/time.js';

const routes = [];
function add(method, pattern, handler, { isPublic = false } = {}) {
  const keys = [];
  const re = new RegExp(`^${pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; })}/?$`);
  routes.push({ method, re, keys, handler, isPublic });
}

async function mustGetTrip(user, id) {
  const trip = await store.getTrip(user.sub, id);
  if (!trip) throw new HttpError(404, 'Trip not found');
  return trip;
}

const isDemoUser = (user) => user?.email?.toLowerCase() === config.demoEmail;

// ---- Public ----
add('GET', '/health', async () => ({ ok: true, store: config.store, notifier: config.notifier, ai: config.bedrockModelId ? 'bedrock' : 'rules' }), { isPublic: true });
add('GET', '/stations', async () => ({ stations: STATIONS }), { isPublic: true });
add('GET', '/trains', async ({ query }) => ({ trains: trainsBetween(query.from, query.to) }), { isPublic: true });
add('GET', '/share/:shareId', async ({ params }) => {
  const ptr = await store.getShare(params.shareId);
  if (!ptr) throw new HttpError(404, 'This share link is not valid anymore');
  const trip = await store.getTrip(ptr.userId, ptr.tripId);
  if (!trip) throw new HttpError(404, 'Trip not found');
  return buildShareView(trip, Date.now());
}, { isPublic: true });

// ---- Signed in ----
// Real trains between two stations (RailRadar). Signed in only, because it uses the small free quota.
add('GET', '/trains/live', async ({ query }) => realTrainsBetween(query.from, query.to, query.date));
add('GET', '/me', async ({ user }) => ({ user: { ...user, isDemo: isDemoUser(user) } }));

add('GET', '/trips', async ({ user }) => {
  const now = Date.now();
  const trips = await store.listTrips(user.sub);
  return {
    trips: trips
      .sort((a, b) => (a.status === b.status ? a.leg2.schedDep - b.leg2.schedDep : a.status === 'active' ? -1 : 1))
      .map((t) => {
        const ev = t.status === 'active' ? evaluate(t, now) : t.lastEval;
        return {
          id: t.id, title: t.title, status: t.status, outcome: t.outcome || null, leg1: t.leg1, leg2: t.leg2, isDemo: t.isDemo,
          unread: (t.alerts || []).filter((a) => !a.read).length,
          eval: ev ? { level: ev.level, gapMin: ev.gapMin, need: ev.transfer.min, observedDelay: ev.observedDelay, uncertain: ev.uncertain, ageMin: ev.ageMin } : null,
        };
      }),
  };
});

add('POST', '/trips', async ({ user, body }) => {
  const now = Date.now();
  const trip = await createTrip(user, body || {}, now);
  return buildView(trip, now);
});

add('GET', '/trips/:id', async ({ user, params }) => buildView(await mustGetTrip(user, params.id), Date.now()));

add('DELETE', '/trips/:id', async ({ user, params }) => {
  await mustGetTrip(user, params.id);
  await store.deleteTrip(user.sub, params.id);
  return { ok: true };
});

// Fog Simulator: change the fake feed, then check right away.
add('POST', '/trips/:id/simulate', async ({ user, params, body }) => {
  const now = Date.now();
  const trip = await mustGetTrip(user, params.id);
  if (trip.status !== 'active') throw new HttpError(400, 'This trip is finished');
  const label = simulate(trip, body?.action, Number(body?.value ?? 0), now);
  trip.events = [...(trip.events || []), { id: `${now}-sim`, at: now, kind: 'sim', text: label.en, texts: label }].slice(-60);
  await processTrip(trip, now, { drift: false });
  await store.putTrip(trip);
  return buildView(trip, now);
});

// Same as one EventBridge tick, for this trip only.
add('POST', '/trips/:id/check', async ({ user, params }) => {
  const now = Date.now();
  const trip = await mustGetTrip(user, params.id);
  await processTrip(trip, now, { drift: true });
  await store.putTrip(trip);
  return buildView(trip, now);
});

add('POST', '/trips/:id/advice', async ({ user, params, body }) => {
  const now = Date.now();
  const trip = await mustGetTrip(user, params.id);
  const ev = trip.status === 'active' ? evaluate(trip, now) : trip.lastEval;
  const next = findNextTrains({ from: trip.leg2.from, to: trip.leg2.to, afterMs: ev.expectedArr + ev.transfer.min * MIN, excludeNo: trip.leg2.trainNo, limit: 1 })[0] || null;
  return getAdvice({ trip, ev, next }, body?.question, body?.lang || trip.lang);
});

add('POST', '/trips/:id/alerts/read', async ({ user, params }) => {
  const trip = await mustGetTrip(user, params.id);
  trip.alerts = (trip.alerts || []).map((a) => ({ ...a, read: true }));
  await store.putTrip(trip);
  return { ok: true };
});

add('POST', '/trips/:id/lang', async ({ user, params, body }) => {
  const trip = await mustGetTrip(user, params.id);
  trip.lang = body?.lang === 'hi' ? 'hi' : 'en';
  await store.putTrip(trip);
  return buildView(trip, Date.now());
});

add('POST', '/demo/reset', async ({ user }) => {
  if (!isDemoUser(user)) throw new HttpError(403, 'Only the demo account can reset demo trips');
  const trips = await resetDemo(user, Date.now());
  return { ok: true, count: trips.length };
});

export async function handleRequest({ method, path, body, user, query = {} }) {
  if (method === 'OPTIONS') return { status: 204, body: {} };
  for (const r of routes) {
    if (r.method !== method) continue;
    const m = path.match(r.re);
    if (!m) continue;
    if (!r.isPublic && !user) return { status: 401, body: { error: 'Please log in' } };
    const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
    try {
      return { status: 200, body: await r.handler({ user, params, body, query }) };
    } catch (err) {
      const status = err.status || 500;
      if (status >= 500) console.error(err);
      return { status, body: { error: err.message || 'Something went wrong' } };
    }
  }
  return { status: 404, body: { error: `No route for ${method} ${path}` } };
}
