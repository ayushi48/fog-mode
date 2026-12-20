// ─────────────────────────────────────────────────────────────
// MOCK TRAIN FEED + FOG SIMULATOR
// Real Indian train APIs are hard to get, so this file pretends
// to be a live feed. It is patchy on purpose (skips updates).
// Swap driftFeeds() for a real API call later.
// ─────────────────────────────────────────────────────────────
import { MIN } from './time.js';

const MAX_REPORTS = 20;
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const clampDelay = (d) => Math.max(0, Math.min(240, Math.round(d)));

function push(feed, report) {
  feed.reports.push(report);
  if (feed.reports.length > MAX_REPORTS) feed.reports.splice(0, feed.reports.length - MAX_REPORTS);
}

export function initFeeds(now, { delay1 = 0, platform1, platform2 } = {}) {
  return {
    leg1: { reports: [{ at: now - 5 * MIN, delayMin: delay1 }], platform: platform1 ?? rand(1, 6), mode: 'auto', paused: false },
    leg2: { reports: [{ at: now - 5 * MIN, delayMin: 0 }], platform: platform2 ?? rand(1, 6), mode: 'auto', paused: false },
  };
}

// One "tick" of the fake live feed.
// skip = legs that already got a real report from live.js this check.
export function driftFeeds(trip, now, fogLevel, skip = {}) {
  const legs = [
    ['leg1', fogLevel === 'dense' ? [0, 6] : fogLevel === 'moderate' ? [-1, 4] : [-2, 3]],
    ['leg2', [-1, 2]],
  ];
  for (const [key, [lo, hi]] of legs) {
    const feed = trip.feeds[key];
    if (skip[key]) continue;
    if (feed.mode !== 'auto' || feed.paused) continue;
    const last = feed.reports[feed.reports.length - 1];
    if (last && now - last.at < 4 * MIN) continue;
    if (Math.random() < 0.25) continue; // patchy: some updates never arrive
    const base = last?.delayMin ?? 0;
    push(feed, { at: now, delayMin: clampDelay(base + rand(lo, hi)) });
    if (key === 'leg2' && Math.random() < 0.03) feed.platform = otherPlatform(feed.platform);
  }
}

function otherPlatform(p) {
  let n = p;
  while (n === p) n = rand(1, 8);
  return n;
}

// Fog Simulator actions (used in the demo video).
export function simulate(trip, action, value, now) {
  const f1 = trip.feeds.leg1;
  const f2 = trip.feeds.leg2;
  const cur1 = f1.reports[f1.reports.length - 1]?.delayMin ?? 0;
  switch (action) {
    case 'set_delay': {
      f1.mode = 'manual';
      f1.paused = false;
      push(f1, { at: now, delayMin: clampDelay(value), simulated: true });
      return { en: `Train 1 delay set to ${clampDelay(value)} min`, hi: `ट्रेन 1 की देरी ${clampDelay(value)} मिनट सेट की` };
    }
    case 'leg2_delay': {
      f2.mode = 'manual';
      push(f2, { at: now, delayMin: clampDelay(value), simulated: true });
      return { en: `Train 2 delay set to ${clampDelay(value)} min`, hi: `ट्रेन 2 की देरी ${clampDelay(value)} मिनट सेट की` };
    }
    case 'fog_scenario': {
      // 4 updates over 40 min with the delay climbing: shows the trend logic.
      f1.mode = 'manual';
      f1.paused = false;
      const v = cur1;
      f1.reports = [
        { at: now - 40 * MIN, delayMin: v, simulated: true },
        { at: now - 28 * MIN, delayMin: v + 6, simulated: true },
        { at: now - 16 * MIN, delayMin: v + 13, simulated: true },
        { at: now - 4 * MIN, delayMin: v + 21, simulated: true },
      ];
      return { en: `Fog scenario: delay climbed ${v} → ${v + 21} min over 40 min`, hi: `कोहरा बढ़ा: 40 मिनट में देरी ${v} → ${v + 21} मिनट हुई` };
    }
    case 'drop_updates': {
      // Feed goes silent, and the last update is now 35 min old.
      f1.mode = 'manual';
      f1.paused = true;
      f1.reports = f1.reports.map((r) => ({ ...r, at: r.at - 35 * MIN }));
      return { en: 'Live updates dropped (last update is now 35 min old)', hi: 'लाइव अपडेट बंद (आखिरी अपडेट अब 35 मिनट पुराना है)' };
    }
    case 'resume_updates': {
      f1.paused = false;
      push(f1, { at: now, delayMin: cur1, simulated: true });
      return { en: 'Live updates are back', hi: 'लाइव अपडेट फिर से आने लगे' };
    }
    case 'toggle_fog': {
      trip.fogOverride = trip.fogOverride === true ? false : true;
      return trip.fogOverride ? { en: 'Dense fog switched ON', hi: 'घना कोहरा चालू' } : { en: 'Fog switched OFF', hi: 'कोहरा बंद' };
    }
    case 'change_platform': {
      f2.platform = otherPlatform(f2.platform);
      return { en: `Train 2 platform changed to ${f2.platform}`, hi: `ट्रेन 2 का प्लेटफॉर्म बदलकर ${f2.platform} हुआ` };
    }
    case 'auto_feed': {
      f1.liveCheckedAt = null; // ask the live API again at the next check
      f2.liveCheckedAt = null;
      f1.mode = 'auto';
      f2.mode = 'auto';
      f1.paused = false;
      return { en: 'Back to the automatic (random) live feed', hi: 'फिर से अपने-आप चलने वाली (रैंडम) लाइव फीड' };
    }
    default:
      throw Object.assign(new Error(`Unknown simulator action: ${action}`), { status: 400 });
  }
}
