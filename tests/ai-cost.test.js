import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimateTokens, monthlyTokens, apiCost, rankApiCosts, localCost, breakEvenMonths, API_MODELS } from '../src/ai-cost/costs.js';

test('token estimate is about 4 characters per token', () => {
  const t = estimateTokens('a'.repeat(400));
  assert.equal(t.tokens, 100);
  assert.ok(t.low < t.tokens && t.high > t.tokens);
  assert.equal(estimateTokens('').tokens, 0);
  // Many short words count by words instead.
  assert.equal(estimateTokens('a b c d e f').tokens, 8);
});

test('monthly API cost from per-million prices', () => {
  const v = monthlyTokens({ requestsPerDay: 1000, inputTokens: 2000, outputTokens: 500, daysPerMonth: 30 });
  assert.equal(v.requests, 30000);
  assert.equal(v.input, 60e6);
  assert.equal(v.output, 15e6);
  // 60M x $4 + 15M x $20 = $240 + $300
  assert.equal(apiCost(v, { input: 4, output: 20 }), 540);
});

test('ranking is cheapest first and covers every model', () => {
  const r = rankApiCosts({ requestsPerDay: 100, inputTokens: 1000, outputTokens: 1000 });
  assert.equal(r.length, API_MODELS.length);
  for (let i = 1; i < r.length; i++) assert.ok(r[i].monthly >= r[i - 1].monthly);
});

test('local cost and break-even', () => {
  const l = localCost({ hardwareCost: 2400, lifeMonths: 24, watts: 400, hoursPerDay: 5, pricePerKWh: 0.15, daysPerMonth: 30 });
  assert.equal(l.energyKWh, 60);
  assert.ok(Math.abs(l.electricity - 9) < 1e-9);
  assert.equal(l.amortization, 100);
  assert.ok(Math.abs(breakEvenMonths(209, l, 2400) - 12) < 1e-9);
  assert.equal(breakEvenMonths(5, l, 2400), null);
});
