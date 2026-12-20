import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, transferInfo } from '../src/lib/riskEngine.js';
import { decide, initialAlertState } from '../src/lib/alertPolicy.js';

const MIN = 60_000;
const NOW = Date.UTC(2026, 11, 20, 15, 0);

function trip({ gap = 25, reports, mode = 'bridge', p1 = 2, p2 = 5, leg2Reports } = {}) {
  const arr = NOW + 60 * MIN;
  return {
    leg1: { trainNo: '1', from: 'NDLS', to: 'CNB', schedDep: arr - 290 * MIN, schedArr: arr },
    leg2: { trainNo: '2', from: 'CNB', to: 'PNBE', schedDep: arr + gap * MIN },
    transfer: { mode },
    feeds: {
      leg1: { reports: reports || [{ at: NOW - 15 * MIN, delayMin: 3 }, { at: NOW - 5 * MIN, delayMin: 3 }], platform: p1 },
      leg2: { reports: leg2Reports || [{ at: NOW - 5 * MIN, delayMin: 0 }], platform: p2 },
    },
  };
}

test('on-time train with a good gap is SAFE', () => {
  const ev = evaluate(trip(), NOW);
  assert.equal(ev.level, 'SAFE');
  assert.equal(ev.gapMin, 22);
  assert.equal(ev.transfer.min, 8);
});

test('rising delay is projected forward and flags risk early', () => {
  const rising = [
    { at: NOW - 40 * MIN, delayMin: 0 },
    { at: NOW - 25 * MIN, delayMin: 5 },
    { at: NOW - 5 * MIN, delayMin: 10 },
  ];
  const ev = evaluate(trip({ reports: rising }), NOW);
  assert.equal(ev.trend, 'rising');
  assert.ok(ev.projectedDelay > ev.observedDelay, 'projected should be more than observed');
  assert.notEqual(ev.level, 'SAFE');
});

test('old data can never be shown as SAFE', () => {
  const old = [{ at: NOW - 70 * MIN, delayMin: 0 }, { at: NOW - 50 * MIN, delayMin: 0 }];
  const ev = evaluate(trip({ gap: 40, reports: old }), NOW);
  assert.equal(ev.uncertain, true);
  assert.equal(ev.level, 'AT_RISK');
});

test('a delay bigger than the gap is LIKELY_MISS', () => {
  const ev = evaluate(trip({ reports: [{ at: NOW - 3 * MIN, delayMin: 30 }] }), NOW);
  assert.equal(ev.level, 'LIKELY_MISS');
});

test('transfer time: same platform 2, elderly 15, auto uses platform numbers', () => {
  assert.equal(transferInfo({ transfer: { mode: 'same' }, feeds: {} }).min, 2);
  assert.equal(transferInfo({ transfer: { mode: 'assist' }, feeds: {} }).min, 15);
  assert.equal(transferInfo({ transfer: { mode: 'auto' }, feeds: { leg1: { platform: 3 }, leg2: { platform: 3 } } }).min, 2);
  assert.equal(transferInfo({ transfer: { mode: 'auto' }, feeds: { leg1: { platform: 1 }, leg2: { platform: 8 } } }).min, 10);
});

test('fresh delay on train 2 gives half credit', () => {
  const ev = evaluate(trip({ leg2Reports: [{ at: NOW - 2 * MIN, delayMin: 10 }] }), NOW);
  assert.equal(ev.leg2Delay, 10);
  assert.equal(ev.gapMin, 27);
});

test('alert policy: first check starts tracking, small worsening waits one check', () => {
  const ctx = { now: NOW };
  let r = decide(initialAlertState(), { level: 'SAFE', slackMin: 8, minutesToDep: 90, confidence: 90, ageMin: 5 }, ctx);
  assert.equal(r.alerts[0].type, 'started');
  r = decide(r.state, { level: 'AT_RISK', slackMin: 3, minutesToDep: 85, confidence: 90, ageMin: 5 }, ctx);
  assert.equal(r.alerts.length, 0, 'should wait for one more check');
  r = decide(r.state, { level: 'AT_RISK', slackMin: 2, minutesToDep: 80, confidence: 90, ageMin: 5 }, ctx);
  assert.equal(r.alerts[0].type, 'worse');
  r = decide(r.state, { level: 'AT_RISK', slackMin: 2, minutesToDep: 78, confidence: 90, ageMin: 5 }, ctx);
  assert.equal(r.alerts.length, 0, 'no repeat alert for the same level');
});

test('alert policy: LIKELY_MISS alerts right away', () => {
  const s = { ...initialAlertState(), lastLevel: 'SAFE', lastSlack: 8 };
  const r = decide(s, { level: 'LIKELY_MISS', slackMin: -5, minutesToDep: 70, confidence: 90, ageMin: 3 }, { now: NOW });
  assert.equal(r.alerts[0].type, 'worse');
  assert.equal(r.alerts[0].level, 'LIKELY_MISS');
});
