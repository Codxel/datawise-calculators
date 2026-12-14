import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paypalFee, ebayFee, etsyFee } from '../src/fees/fees.js';
import { solveCpm, youtubeEarnings } from '../src/creator/cpm.js';

test('PayPal checkout fee and the reverse calculation', () => {
  const r = paypalFee({ amount: 100 });
  assert.equal(r.fee, 3.98);
  assert.equal(r.net, 96.02);
  const back = paypalFee({ amount: r.askFor });
  assert.ok(Math.abs(back.net - 100) <= 0.01);
  assert.equal(paypalFee({ amount: 100, international: true }).fee, 5.48);
  assert.equal(paypalFee({ amount: 100, rate: 'goods' }).fee, 2.99);
});

test('eBay final value fee includes shipping and the per-order fee', () => {
  const r = ebayFee({ itemPrice: 50, shipping: 10 });
  assert.equal(r.finalValue, 8.16);
  assert.equal(r.orderFee, 0.4);
  assert.equal(r.fees, 8.56);
  assert.equal(ebayFee({ itemPrice: 8 }).orderFee, 0.3);
  const big = ebayFee({ itemPrice: 8500 });
  assert.equal(big.finalValue, Math.round((7500 * 0.136 + 1000 * 0.0235) * 100) / 100);
});

test('Etsy fees with and without Offsite Ads', () => {
  const r = etsyFee({ itemPrice: 40, shipping: 5 });
  assert.equal(r.transaction, 2.93);
  assert.equal(r.processing, 1.6);
  assert.equal(r.fees, 4.72);
  const ad = etsyFee({ itemPrice: 40, shipping: 5, offsiteAd: true });
  assert.equal(ad.offsite, 6.75);
  assert.equal(etsyFee({ itemPrice: 2000, offsiteAd: true }).offsite, 100);
});

test('CPM solves the missing value', () => {
  assert.equal(solveCpm({ cost: 500, impressions: 100000 }).cpm, 5);
  assert.equal(solveCpm({ cost: 500, cpm: 5 }).impressions, 100000);
  assert.equal(solveCpm({ impressions: 100000, cpm: 5 }).cost, 500);
  const k = solveCpm({ cost: 500, impressions: 100000, clicks: 1000 });
  assert.equal(k.ctr, 0.01);
  assert.equal(k.cpc, 0.5);
  assert.equal(solveCpm({ cost: 500 }), null);
});

test('YouTube earnings range', () => {
  const r = youtubeEarnings({ monthlyViews: 100000, rpmLow: 2, rpmHigh: 5, shortsViews: 1000000, shortsRpmLow: 0.03, shortsRpmHigh: 0.08 });
  assert.equal(r.monthlyLow, 230);
  assert.equal(r.monthlyHigh, 580);
  assert.equal(r.yearlyHigh, 6960);
});
