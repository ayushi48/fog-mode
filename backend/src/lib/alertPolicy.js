// ─────────────────────────────────────────────────────────────
// ALERT POLICY — decides WHEN to send an alert.
//  • Alert only when the level changes, never every check.
//  • Getting worse: one noisy update is not enough. Wait for one
//    more check, UNLESS it is LIKELY_MISS, urgent (<30 min left)
//    or a big jump (spare time changed by 10+ min).
//  • Getting better ("pulled-in" good news): needs 2 checks in a
//    row and decent confidence, so we don't flip-flop.
//  • One-time alerts: lost updates, platform change, fog, go now.
// ─────────────────────────────────────────────────────────────
import { LEVEL_RANK } from './riskEngine.js';
import { MIN } from './time.js';

export function initialAlertState() {
  return {
    lastLevel: null,
    lastSlack: null,
    pending: null,
    lastAlertAt: 0,
    sent: { fog: false, goNow: false, stale: false },
    lastPlatform2: null,
  };
}

export function decide(state, ev, ctx) {
  const s = structuredClone(state || initialAlertState());
  const alerts = [];
  const notes = [];

  if (s.lastLevel === null) {
    alerts.push({ type: 'started', level: ev.level });
    s.lastLevel = ev.level;
    s.lastSlack = ev.slackMin;
  } else if (ev.level !== s.lastLevel) {
    const worse = LEVEL_RANK[ev.level] > LEVEL_RANK[s.lastLevel];
    const urgent = ev.minutesToDep <= 30;
    const bigJump = Math.abs(ev.slackMin - (s.lastSlack ?? ev.slackMin)) >= 10;
    const confirmed = s.pending?.level === ev.level && s.pending.count >= 1;
    let why = null;
    if (worse) {
      if (ev.level === 'LIKELY_MISS') why = 'likely_miss';
      else if (urgent) why = 'urgent';
      else if (bigJump) why = 'big_jump';
      else if (confirmed) why = 'confirmed';
    } else if (ev.confidence >= 60 && (confirmed || urgent)) {
      why = confirmed ? 'confirmed' : 'urgent';
    }

    if (why) {
      alerts.push({ type: worse ? 'worse' : 'better', level: ev.level, from: s.lastLevel, why });
      s.lastLevel = ev.level;
      s.lastAlertAt = ctx.now;
      s.pending = null;
    } else {
      const count = s.pending?.level === ev.level ? s.pending.count + 1 : 1;
      s.pending = { level: ev.level, count };
      if (count === 1) notes.push({ key: worse ? 'hold_worse' : 'hold_better', params: { level: ev.level } });
    }
    s.lastSlack = ev.slackMin;
  } else {
    s.pending = null;
    s.lastSlack = ev.slackMin;
  }

  // Lost live updates
  if (ev.ageMin != null && ev.ageMin > 30 && !s.sent.stale && ev.minutesToDep <= 180) {
    alerts.push({ type: 'stale', level: ev.level });
    s.sent.stale = true;
  }
  if (ev.ageMin != null && ev.ageMin <= 15) s.sent.stale = false;

  // Train 2 platform changed
  if (ctx.platform2 != null) {
    if (s.lastPlatform2 != null && s.lastPlatform2 !== ctx.platform2) {
      alerts.push({ type: 'platform', level: ev.level, from: s.lastPlatform2, to: ctx.platform2 });
    }
    s.lastPlatform2 = ctx.platform2;
  }

  // Fog risk (before the delay happens)
  if (ctx.fog?.level === 'dense' && !s.sent.fog && ev.minutesToDep <= 480) {
    alerts.push({ type: 'fog', level: ev.level });
    s.sent.fog = true;
  }
  if (ctx.fog?.level === 'clear') s.sent.fog = false;

  // Go Now reminder (15 min before you should leave home)
  if (ctx.goNowAt && !s.sent.goNow && ctx.now >= ctx.goNowAt - 15 * MIN && ctx.now < ctx.leg1Dep) {
    alerts.push({ type: 'go_now', level: ev.level, leaveBy: ctx.goNowAt });
    s.sent.goNow = true;
  }

  return { alerts, state: s, notes };
}
