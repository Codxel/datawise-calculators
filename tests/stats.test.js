import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normCdf, normInv } from '../src/stats/normal.js';
import { significance, sampleSize } from '../src/stats/abtest.js';
import { describe, parseNumbers, zScore } from '../src/stats/describe.js';

const close = (a, b, tol = 1e-3) => Math.abs(a - b) < tol;

test('normal distribution helpers', () => {
  assert.ok(close(normCdf(0), 0.5, 1e-7));
  assert.ok(close(normCdf(1.959964), 0.975, 1e-6));
  assert.ok(close(normInv(0.975), 1.959964, 1e-6));
  assert.ok(close(normInv(0.8), 0.841621, 1e-6));
  assert.ok(close(normInv(0.001), -3.090232, 1e-5));
});

test('two-proportion z-test matches a textbook example', () => {
  // 200/1000 vs 250/1000: z = 2.68, p = 0.0073
  const r = significance({ visitorsA: 1000, conversionsA: 200, visitorsB: 1000, conversionsB: 250 });
  assert.ok(close(r.z, 2.68, 0.01));
  assert.ok(close(r.pValue, 0.0073, 0.0005));
  assert.equal(r.significant, true);
  assert.ok(close(r.lift, 0.25));
  assert.ok(r.ciLow > 0 && r.ciHigh > r.ciLow);
  const weak = significance({ visitorsA: 500, conversionsA: 50, visitorsB: 500, conversionsB: 55 });
  assert.equal(weak.significant, false);
  assert.equal(significance({ visitorsA: 10, conversionsA: 20, visitorsB: 10, conversionsB: 1 }), null);
});

test('sample size matches common calculators', () => {
  // 5% baseline, 20% relative lift, 95% / 80%: about 8,150 per variant.
  const s = sampleSize({ baselinePct: 5, liftPct: 20, dailyVisitors: 1000 });
  assert.ok(s.perVariant > 8000 && s.perVariant < 8300, String(s.perVariant));
  assert.equal(s.total, s.perVariant * 2);
  assert.equal(s.days, Math.ceil(s.total / 1000));
  assert.equal(sampleSize({ baselinePct: 0, liftPct: 10 }), null);
});

test('descriptive statistics', () => {
  const d = describe(parseNumbers('2, 4, 4, 4, 5, 5, 7, 9'));
  assert.equal(d.count, 8);
  assert.equal(d.mean, 5);
  assert.equal(d.median, 4.5);
  assert.equal(d.popSd, 2);
  assert.ok(close(d.sampleSd, 2.13809, 1e-5));
  assert.equal(describe([3]).sampleSd, null);
  assert.equal(describe([]), null);
  assert.deepEqual(parseNumbers('1\n-2.5\t3e2'), [1, -2.5, 300]);
  assert.equal(zScore(9, 5, 2), 2);
});
