// Tests for live data (Open-Meteo fog + RailRadar trains). fetch is faked, so no internet is needed.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { fogLevelFrom, refreshLive, wantsLiveTrain } from '../src/lib/live.js';
import { fogAdvisory } from '../src/lib/fog.js';
import { initFeeds, driftFeeds } from '../src/lib/feed.js';

const MIN = 60_000;
const realFetch = globalThis.fetch;
let calls;

function fakeFetch(routes) {
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    for (const [part, reply] of routes) {
      if (String(url).includes(part)) {
        const r = typeof reply === 'function' ? reply(url) : reply;
        return { status: r.status ?? 200, json: async () => r.body };
      }
    }
    throw new Error(`no fake for ${url}`);
  };
}

function trip(now, over = {}) {
  return {
    isDemo: false,
    leg1: { trainNo: '11057', from: 'NDLS', to: 'CNB', schedDep: now - 60 * MIN, schedArr: now + 120 * MIN },
    leg2: { trainNo: '12139', from: 'CNB', to: 'PNBE', schedDep: now + 150 * MIN },
    feeds: initFeeds(now - 10 * MIN),
    fogOverride: null,
    ...over,
  };
}

const forecast = (now, vis, code = 3) => ({
  body: { hourly: { time: [0, 1, 2, 3].map((h) => Math.floor((now + h * 60 * MIN) / 1000)), visibility: [5000, vis, 8000, 9000], weather_code: [3, code, 3, 3] } },
});

beforeEach(() => {
  calls = [];
  config.railRadarKey = '';
  config.liveWeather = true;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

test('visibility turns into fog levels', () => {
  assert.equal(fogLevelFrom(150, 45), 'dense');
  assert.equal(fogLevelFrom(600, 3), 'moderate');
  assert.equal(fogLevelFrom(5000, 45), 'moderate'); // fog code even with OK visibility
  assert.equal(fogLevelFrom(5000, 3), 'clear');
});

test('Open-Meteo forecast is used for the fog card, worst hour wins', async () => {
  const now = Date.UTC(2026, 11, 20, 6, 0); // midday IST: the mock alone would say "clear"
  fakeFetch([['api.open-meteo.com', forecast(now, 120, 45)]]);
  const t = trip(now);
  await refreshLive(t, now);
  const fog = fogAdvisory(t, now);
  assert.equal(fog.source, 'open-meteo');
  assert.equal(fog.level, 'dense');
  assert.equal(fog.visibilityM, 120);
});

test('simulator fog switch still wins over the real forecast', async () => {
  const now = Date.UTC(2026, 11, 20, 6, 0);
  fakeFetch([['api.open-meteo.com', forecast(now, 8000)]]);
  const t = trip(now, { fogOverride: true });
  await refreshLive(t, now);
  assert.equal(fogAdvisory(t, now).level, 'dense');
});

test('weather API down: falls back to the sample forecast, no crash', async () => {
  const now = Date.UTC(2026, 11, 22, 6, 0); // another day, so the earlier tests' cached forecast is not reused
  fakeFetch([['api.open-meteo.com', { status: 500, body: {} }]]);
  const t = trip(now);
  await refreshLive(t, now);
  assert.notEqual(fogAdvisory(t, now).source, 'open-meteo');
});

test('only real typed train numbers use RailRadar (not demo or sample trains, not without a key)', () => {
  const now = Date.now();
  assert.equal(wantsLiveTrain(trip(now), 'leg1'), false); // no key
  config.railRadarKey = 'test-key';
  assert.equal(wantsLiveTrain(trip(now), 'leg1'), true);
  assert.equal(wantsLiveTrain(trip(now, { isDemo: true }), 'leg1'), false);
});

test('RailRadar delay goes into the feed with its real update time, and the sample feed leaves it alone', async () => {
  const now = Date.UTC(2026, 11, 20, 6, 0);
  config.railRadarKey = 'test-key';
  config.liveWeather = false;
  const updated = new Date(now - 7 * MIN).toISOString();
  fakeFetch([['api.railradar.in/v1/trains/11057/live', { body: { data: { delayMinutes: 23, lastUpdatedAt: updated, route: [{ stationCode: 'CNB', platform: '4' }] } } }]]);
  const t = trip(now, { leg2: { trainNo: '12139', from: 'CNB', to: 'PNBE', schedDep: now + 600 * MIN } }); // leg2 not running yet
  const live = await refreshLive(t, now);
  assert.deepEqual(live, { leg1: true, leg2: false });
  const last = t.feeds.leg1.reports.at(-1);
  assert.equal(last.delayMin, 23);
  assert.equal(last.at, now - 7 * MIN);
  assert.equal(t.feeds.leg1.platform, 4);
  assert.equal(t.feeds.leg1.source, 'live');
  const before = t.feeds.leg1.reports.length;
  driftFeeds(t, now + 10 * MIN, 'clear', live);
  assert.equal(t.feeds.leg1.reports.length, before);
  assert.equal(calls.filter((u) => u.includes('railradar')).length, 1); // leg2 was not asked about
});

test('RailRadar is asked at most every 15 min, and errors fall back to the sample feed', async () => {
  const now = Date.UTC(2026, 11, 20, 6, 0);
  config.railRadarKey = 'test-key';
  config.liveWeather = false;
  fakeFetch([['api.railradar.in', { status: 404, body: { error: { code: 'TRAIN_NOT_FOUND' } } }]]);
  const t = trip(now, { leg1: { trainNo: '19999', from: 'NDLS', to: 'CNB', schedDep: now - 60 * MIN, schedArr: now + 120 * MIN }, leg2: { trainNo: '1', from: 'CNB', to: 'PNBE', schedDep: now + 150 * MIN } });
  const live = await refreshLive(t, now);
  assert.equal(live.leg1, false);
  assert.equal(t.feeds.leg1.source, 'sample');
  await refreshLive(t, now + 5 * MIN);
  assert.equal(calls.length, 1); // no second call so soon
});

test('real trains between stations: typed names are looked up, next-day arrivals are counted', async () => {
  config.railRadarKey = 'test-key';
  const { realTrainsBetween } = await import('../src/lib/live.js');
  fakeFetch([
    ['/lookup/search/stations', { body: { data: [{ code: 'ADI', name: 'Ahmedabad Jn' }] } }],
    ['/trains/between/PNBE/ADI', { body: { data: { trains: [
      { train: { number: '19484', name: 'Azimabad Express', type: 'Mail/Express', runDays: ['sun'] }, from: { departure: '21:05', day: 1 }, to: { arrival: '13:35', day: 3 }, duration: 2430 },
      { train: { number: '12948', name: 'Azimabad SF' }, from: { departure: '06:10', day: 1 }, to: { arrival: '20:00', day: 2 }, duration: 2270 },
    ] } } }],
  ]);
  const r = await realTrainsBetween('PNBE', 'Ahmedabad Junction', '2026-12-20');
  assert.equal(r.source, 'railradar');
  assert.equal(r.to.code, 'ADI');
  assert.deepEqual(r.trains.map((t) => [t.no, t.dep, t.arr, t.arrDays]), [['12948', '06:10', '20:00', 1], ['19484', '21:05', '13:35', 2]]);
  const again = await realTrainsBetween('PNBE', 'Ahmedabad Junction', '2026-12-20');
  assert.equal(again.trains.length, 2);
  assert.equal(calls.length, 2); // second time came from memory, no new requests
});

test('real trains between stations: no key means no request', async () => {
  const { realTrainsBetween } = await import('../src/lib/live.js');
  fakeFetch([]);
  const r = await realTrainsBetween('PNBE', 'ADI', '2026-12-20');
  assert.equal(r.source, 'off');
  assert.equal(calls.length, 0);
});
