import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solve, marginToMarkup, markupToMargin, breakEven } from '../src/business/margin.js';
import { payoff, compareStrategies } from '../src/debt/payoff.js';
import { hourlyRate, takeHome, salaryToHourly } from '../src/work/rate.js';

const close = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;

test('margin and markup from any two inputs', () => {
  const r = solve({ cost: 70, price: 100 });
  assert.ok(close(r.marginPct, 30) && close(r.markupPct, 300 / 7));
  assert.ok(close(solve({ cost: 70, marginPct: 30 }).price, 100));
  assert.ok(close(solve({ cost: 50, markupPct: 100 }).price, 100));
  assert.ok(close(solve({ price: 100, marginPct: 25 }).cost, 75));
  assert.ok(close(solve({ price: 150, markupPct: 50 }).cost, 100));
  assert.equal(solve({ cost: 10 }), null);
  assert.equal(solve({ cost: 10, marginPct: 100 }), null);
  assert.ok(close(marginToMarkup(50), 100));
  assert.ok(close(markupToMargin(100), 50));
});

test('break-even units', () => {
  const b = breakEven({ fixedCosts: 1000, pricePerUnit: 25, variableCostPerUnit: 15 });
  assert.equal(b.units, 100);
  assert.equal(b.revenue, 2500);
  assert.equal(breakEven({ fixedCosts: 1000, pricePerUnit: 10, variableCostPerUnit: 12 }), null);
});

test('single debt matches the amortization formula', () => {
  // $10,000 at 12% APR, $200/month: 70 months (closed form: n = 69.66).
  const r = payoff([{ balance: 10000, apr: 12, minPayment: 200 }], { strategy: 'avalanche' });
  assert.equal(r.months, 70);
  assert.ok(r.totalInterest > 3900 && r.totalInterest < 4000, String(r.totalInterest));
});

test('avalanche never pays more interest than snowball, both beat minimums', () => {
  const debts = [
    { name: 'Card A', balance: 3000, apr: 24, minPayment: 90 },
    { name: 'Car', balance: 8000, apr: 6, minPayment: 200 },
    { name: 'Store card', balance: 600, apr: 29, minPayment: 25 },
  ];
  const c = compareStrategies(debts, 300);
  assert.ok(c.avalanche.totalInterest <= c.snowball.totalInterest + 1e-6);
  assert.ok(c.snowball.months < c.minimum.months);
  assert.equal(c.snowball.payoffOrder[0], 'Store card');
  assert.equal(c.avalanche.payoffOrder[0], 'Store card');
  assert.equal(c.avalanche.debts.find((d) => d.name === 'Car').paidOffMonth, c.avalanche.months);
});

test('a payment below the interest never finishes', () => {
  const r = payoff([{ balance: 10000, apr: 30, minPayment: 100 }], { strategy: 'minimum' });
  assert.equal(r.months, null);
});

test('freelance rate covers tax, costs and platform fee', () => {
  const r = hourlyRate({ targetNet: 48000, taxPct: 20, expenses: 3000, hoursPerWeek: 40, billablePct: 75, weeksOff: 6, platformPct: 10 });
  assert.equal(r.billableHours, 40 * 0.75 * 46);
  assert.ok(close(r.revenueNeeded, 60000 + 3000));
  assert.ok(close(r.billed, 70000));
  assert.ok(close(r.hourly, 70000 / 1380));
  assert.equal(hourlyRate({ targetNet: 1, taxPct: 0, expenses: 0, hoursPerWeek: 0, billablePct: 50, weeksOff: 0 }), null);
});

test('take-home pay and salary conversion', () => {
  const t = takeHome({ hourly: 25, hoursPerWeek: 40, taxPct: 20 });
  assert.equal(t.grossYear, 52000);
  assert.equal(t.netYear, 41600);
  assert.equal(t.netBiweekly, 1600);
  assert.equal(salaryToHourly(52000), 25);
});
