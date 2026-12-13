import { test } from 'node:test';
import assert from 'node:assert/strict';
import { priceJob, marginToMarkup } from '../src/furniture/pricing.js';

const bookcase = {
  sheets: 3, sheetPrice: 80, boards: 6, boardPrice: 14, hardware: 110, wastePct: 15,
  outside: 40, hours: 18, rate: 45, overheadPerHour: 15, marginPct: 30, taxPct: 0, depositPct: 50,
};

test('default example job', () => {
  const q = priceJob(bookcase);
  assert.ok(Math.abs(q.materials - ((240 + 84) * 1.15 + 110)) < 1e-9);
  assert.equal(q.labor, 810);
  assert.equal(q.overhead, 270);
  assert.ok(Math.abs(q.cost - (q.materials + 40 + 810 + 270)) < 1e-9);
  assert.equal(q.price % 5, 0);
  assert.ok(q.price >= q.cost / 0.7 && q.price < q.cost / 0.7 + 5);
  assert.ok(q.effectiveMargin >= 0.3);
  assert.equal(q.deposit, q.total / 2);
  assert.equal(q.balance, q.total - q.deposit);
});

test('tax is applied on top of the price', () => {
  const q = priceJob({ ...bookcase, taxPct: 10 });
  assert.ok(Math.abs(q.total - q.price * 1.1) < 1e-9);
});

test('margin is capped at 90%', () => {
  const q = priceJob({ ...bookcase, marginPct: 150 });
  assert.ok(q.price <= Math.ceil(q.cost / 0.1 / 5) * 5);
  assert.ok(Number.isFinite(q.price));
});

test('zero hours gives no profit per hour, and empty input is safe', () => {
  assert.equal(priceJob({ ...bookcase, hours: 0 }).profitPerHour, null);
  const empty = priceJob({});
  assert.equal(empty.price, 0);
  assert.equal(empty.effectiveMargin, 0);
});

test('deposit check flags deposits that do not cover materials', () => {
  assert.equal(priceJob({ ...bookcase, depositPct: 50 }).depositCoversMaterials, true);
  assert.equal(priceJob({ ...bookcase, depositPct: 5 }).depositCoversMaterials, false);
});

test('margin to markup conversion', () => {
  assert.ok(Math.abs(marginToMarkup(30) - 42.857142857) < 1e-6);
  assert.equal(marginToMarkup(0), 0);
  assert.equal(marginToMarkup(100), Infinity);
});
