// ─────────────────────────────────────────────────────────────
// RISK ENGINE — the "hard part" of Fog Mode.
// Pure function: (trip, now) -> status. No AWS calls, easy to test.
//
// Ideas:
//  1. Delay trend   : if delay keeps rising, project it forward.
//  2. Data freshness: old data adds a safety margin and lowers
//                     confidence. Old data can never show SAFE.
//  3. Transfer time : depends on platforms / luggage / elderly.
//  4. Train 2 delay : counted only half, and only if fresh.
// ─────────────────────────────────────────────────────────────
import { MIN } from './time.js';

export const LEVEL_RANK = { SAFE: 0, AT_RISK: 1, LIKELY_MISS: 2 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const SAFE_SPARE_MIN = 5; // need at least 5 spare minutes to call it SAFE
export const STALE_AFTER_MIN = 15; // data older than this gets a safety margin
export const UNCERTAIN_AFTER_MIN = 30; // data older than this = uncertain

export function latest(feed) {
  const r = feed?.reports || [];
  return r.length ? r[r.length - 1] : null;
}

// Slope of delay (minutes of delay gained per minute) over the last 60 min of reports.
export function trendOf(feed) {
  const r = feed?.reports || [];
  const last = r[r.length - 1];
  const flat = { slope: 0, label: 'steady', points: r.length };
  if (!last || r.length < 2) return flat;
  const win = r.filter((x) => last.at - x.at <= 60 * MIN);
  if (win.length < 2) return { ...flat, points: win.length };
  const first = win[0];
  const span = (last.at - first.at) / MIN;
  if (span <= 0) return flat;
  const slope = clamp((last.delayMin - first.delayMin) / span, -0.3, 1.0);
  const label = slope > 0.08 ? 'rising' : slope < -0.08 ? 'falling' : 'steady';
  return { slope, label, points: win.length, fromDelay: first.delayMin, toDelay: last.delayMin, spanMin: Math.round(span) };
}

// How many minutes the person needs to change trains.
export function transferInfo(trip) {
  const p1 = trip.feeds?.leg1?.platform ?? null;
  const p2 = trip.feeds?.leg2?.platform ?? null;
  const mode = trip.transfer?.mode || 'auto';
  if (mode === 'same') return { min: 2, why: 'same', p1, p2 };
  if (mode === 'bridge') return { min: 8, why: 'bridge', p1, p2 };
  if (mode === 'assist') return { min: 15, why: 'assist', p1, p2 };
  if (p1 && p2) {
    if (p1 === p2) return { min: 2, why: 'auto_same', p1, p2 };
    const gap = Math.abs(p1 - p2);
    return { min: gap <= 2 ? 6 : gap <= 4 ? 8 : 10, why: 'auto_platforms', p1, p2 };
  }
  return { min: 8, why: 'auto_unknown', p1, p2 };
}

export function evaluate(trip, now) {
  const f1 = trip.feeds?.leg1 || {};
  const f2 = trip.feeds?.leg2 || {};
  const l1 = latest(f1);
  const l2 = latest(f2);

  // 1) What we know now
  const observed = l1?.delayMin ?? 0;
  const ageMin = l1 ? Math.max(0, (now - l1.at) / MIN) : null;

  // 2) Where the delay is heading
  const tr = trendOf(f1);
  const arrSched = trip.leg1.schedArr;
  const tRemain = Math.max(0, (arrSched + observed * MIN - now) / MIN);
  const horizon = Math.min(tRemain, 60);
  let extra = tr.slope >= 0 ? tr.slope * horizon * 0.7 : Math.max(tr.slope * horizon * 0.5, -observed * 0.5);
  extra = clamp(extra, -30, 45);
  const projected = Math.max(0, Math.round(observed + extra));

  // 3) Patchy data -> safety margin
  const staleMargin = !l1 ? 10 : ageMin > STALE_AFTER_MIN ? Math.min(20, Math.round((ageMin - STALE_AFTER_MIN) * 0.5)) : 0;

  // 4) Train 2 running late helps a bit (trust only fresh data, only half of it)
  const age2 = l2 ? (now - l2.at) / MIN : Infinity;
  const leg2Delay = l2 && age2 <= 10 ? l2.delayMin : 0;
  const leg2Credit = Math.round(leg2Delay * 0.5);

  // 5) The connection math
  const transfer = transferInfo(trip);
  const effectiveDep = trip.leg2.schedDep + leg2Credit * MIN;
  const expectedArr = arrSched + projected * MIN;
  const gapMin = Math.round((effectiveDep - expectedArr) / MIN); // time between trains
  const slackMin = gapMin - transfer.min; // spare minutes after changing platform
  const worstSlackMin = slackMin - staleMargin;
  const bestSlackMin = Math.round((effectiveDep - (arrSched + observed * MIN)) / MIN) - transfer.min;

  // 6) Confidence (0-100)
  let confidence = 100;
  if (!l1) confidence = 20;
  else {
    if (ageMin > 10) confidence -= Math.min(55, (ageMin - 10) * 1.5);
    if ((f1.reports || []).length < 2) confidence -= 15;
    if (f1.paused) confidence -= 5;
  }
  confidence = Math.round(clamp(confidence, 5, 100));
  const uncertain = confidence < 50 || ageMin == null || ageMin > UNCERTAIN_AFTER_MIN;

  // 7) Decide the level
  let level;
  if (bestSlackMin < 0 || slackMin <= -3) level = 'LIKELY_MISS';
  else if (worstSlackMin >= SAFE_SPARE_MIN && !uncertain) level = 'SAFE';
  else level = 'AT_RISK';

  // 8) Explain the decision ("Why did I get this alert?")
  const reasons = [];
  if (l1) reasons.push({ key: 'delay_now', params: { d: observed } });
  else reasons.push({ key: 'no_data', params: {} });
  if (tr.label === 'rising') reasons.push({ key: 'trend_rising', params: { from: tr.fromDelay, to: tr.toDelay, count: tr.points, mins: tr.spanMin, projected } });
  if (tr.label === 'falling') reasons.push({ key: 'trend_falling', params: { from: tr.fromDelay, to: tr.toDelay, projected } });
  if (l1 && ageMin > STALE_AFTER_MIN) reasons.push({ key: 'stale', params: { age: Math.round(ageMin), margin: staleMargin } });
  reasons.push({ key: 'transfer', params: { min: transfer.min, why: transfer.why, p1: transfer.p1, p2: transfer.p2 } });
  if (leg2Credit > 0) reasons.push({ key: 'leg2_late', params: { d: leg2Delay, credit: leg2Credit } });
  reasons.push({ key: 'slack', params: { gap: gapMin, need: transfer.min, slack: slackMin, level } });

  return {
    level,
    uncertain,
    confidence,
    observedDelay: observed,
    projectedDelay: projected,
    trend: tr.label,
    slope: Number(tr.slope.toFixed(3)),
    ageMin: ageMin == null ? null : Math.round(ageMin),
    lastReportAt: l1?.at ?? null,
    staleMargin,
    transfer,
    gapMin,
    slackMin,
    worstSlackMin,
    bestSlackMin,
    delayLimit: observed + Math.max(0, bestSlackMin), // delay at which you'd miss it
    expectedArr,
    effectiveDep,
    leg2Delay,
    minutesToDep: Math.round((effectiveDep - now) / MIN),
    minutesToArr: Math.round((expectedArr - now) / MIN),
    phase: now > effectiveDep + 10 * MIN ? 'over' : 'live',
    reasons,
    computedAt: now,
  };
}
