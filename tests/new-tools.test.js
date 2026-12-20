import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toApy, apyToApr, earned, timeToEarn, interest, UNIT_YEARS } from '../src/savings/apy.js';
import { PRESETS, businessProfit, sensitivity } from '../src/business/profit.js';
import { tiktokEarnings, twitchEarnings, kickEarnings, subComparison } from '../src/creator/streams.js';

const close = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;

test('APY earnings over a day, a week and a year', () => {
  const day = interest({ principal: 10000, ratePct: 7, amount: 1, unit: 'day' });
  assert.ok(close(day.reinvested, 10000 * (1.07 ** (1 / 365) - 1)));
  assert.ok(close(day.earned, 1.8538, 1e-4));
  assert.ok(close(day.naive, 700 / 365));
  const week = interest({ principal: 10000, ratePct: 7, amount: 1, unit: 'week' });
  assert.ok(close(week.earned, 10000 * (1.07 ** (7 / 365) - 1)));
  const year = interest({ principal: 10000, ratePct: 7, amount: 12, unit: 'month' });
  assert.ok(close(year.earned, 700, 1e-6));
  assert.ok(close(year.balance, 10700, 1e-6));
});

test('withdrawn interest uses the continuous rate and never compounds', () => {
  const r = interest({ principal: 10000, ratePct: 7, amount: 2, unit: 'year', reinvest: false });
  assert.ok(close(r.earned, 10000 * Math.log(1.07) * 2));
  assert.equal(r.balance, 10000);
  assert.ok(r.reinvested > r.withdrawn);
});

test('APR to APY and back', () => {
  assert.ok(close(toApy(12, 'apr', 'monthly'), 1.01 ** 12 - 1));
  assert.ok(close(toApy(5, 'apr', 'continuous'), Math.exp(0.05) - 1));
  assert.equal(toApy(7, 'apy'), 0.07);
  assert.ok(close(apyToApr(1.01 ** 12 - 1, 'monthly'), 0.12));
  assert.ok(close(apyToApr(0.07), Math.log(1.07)));
});

test('time to reach a goal, period table and edge cases', () => {
  assert.ok(close(timeToEarn(1000, 0.1, 100), 1));
  assert.ok(close(timeToEarn(1000, 0.1, 100, false), 100 / (1000 * Math.log(1.1))));
  assert.equal(timeToEarn(1000, 0, 100), null);
  const r = interest({ principal: 1000, ratePct: 5, amount: 1, unit: 'second' });
  assert.equal(r.periods.length, Object.keys(UNIT_YEARS).length);
  assert.ok(r.earned > 0 && r.earned < 1e-4);
  assert.ok(close(r.doublingYears, Math.LN2 / Math.log(1.05)));
  assert.equal(interest({ principal: 1000, ratePct: 5, amount: 1, unit: 'fortnight' }), null);
  assert.equal(earned(1000, -1, 1), null);
});

test('business profit adds up', () => {
  const p = { volume: 100, ticket: 10, days: 30, cogsPct: 30, commissionPct: 10, cardPct: 3, staffHours: 10, wage: 15, rent: 2000, otherFixed: 1000, startup: 60000, ownerHours: 40 };
  const r = businessProfit(p);
  assert.equal(r.revenue, 30000);
  assert.ok(close(r.cogs, 9000) && close(r.commissions, 3000) && close(r.cardFees, 900));
  assert.equal(r.labor, 4500);
  assert.ok(close(r.profit, 30000 - 9000 - 3000 - 900 - 4500 - 3000));
  assert.ok(close(r.margin, r.profit / 30000));
  // Break-even: (4500 + 3000) / (30 × 10 × 0.57)
  assert.ok(close(r.breakEvenVolume, 7500 / 171));
  assert.ok(close(businessProfit({ ...p, volume: r.breakEvenVolume }).profit, 0, 1e-6));
  assert.ok(close(r.paybackMonths, 60000 / r.profit));
  assert.ok(close(r.ownerHourly, r.profit / (40 * 52 / 12)));
});

test('tax only applies to a positive profit, and losses have no payback', () => {
  const base = { ...PRESETS.coffee, taxPct: 25 };
  const r = businessProfit(base);
  assert.ok(close(r.afterTaxMonthly, r.profit * 0.75));
  const loss = businessProfit({ ...base, volume: 10 });
  assert.ok(loss.profit < 0);
  assert.equal(loss.afterTaxMonthly, loss.profit);
  assert.equal(loss.paybackMonths, null);
  assert.equal(businessProfit({}).margin, null);
});

test('every preset is profitable at its own numbers, and sensitivity is monotonic', () => {
  for (const [k, p] of Object.entries(PRESETS)) {
    const r = businessProfit(p);
    assert.ok(r.profit > 0, `${k} should make money at the example numbers`);
    assert.ok(r.margin < 0.45, `${k} margin looks unrealistic`);
    const s = sensitivity(p);
    for (let i = 1; i < s.length; i++) assert.ok(s[i].profit > s[i - 1].profit);
  }
});

test('TikTok, Twitch and Kick earnings', () => {
  const t = tiktokEarnings({ views: 1000000, qualifiedPct: 70, rpmLow: 0.4, rpmHigh: 1, diamonds: 20000, sponsoredPosts: 1, postPrice: 300 });
  assert.equal(t.qualified, 700000);
  assert.ok(close(t.rewardsLow, 280) && close(t.rewardsHigh, 700));
  assert.ok(close(t.live, 100));
  assert.ok(close(t.monthlyLow, 680) && close(t.yearlyHigh, 1100 * 12));

  const w = twitchEarnings({ tier1: 100, tier2: 0, tier3: 0, prime: 0, splitPct: 50, bits: 1000, avgViewers: 100, hours: 10, adMinutes: 3, adViewersPct: 50, adRate: 4 });
  assert.ok(close(w.subsTotal, 249.5));
  assert.ok(close(w.bits, 10));
  assert.equal(w.impressions, 3000);
  assert.ok(close(w.ads, 12));
  assert.ok(close(twitchEarnings({ tier1: 100, splitPct: 70 }).subsTotal, 349.3));

  const k = kickEarnings({ subs: 100, subPrice: 5, subShare: 95, tips: 200, tipFeePct: 3, hours: 80, partnerHourly: 16, partner: false });
  assert.ok(close(k.subs, 475) && close(k.tips, 194));
  assert.equal(k.partner, 0);
  assert.equal(kickEarnings({ hours: 80, partnerHourly: 16, partner: true }).partner, 1280);
  const c = subComparison(100);
  assert.ok(c[0].total > c[1].total && c[1].total > c[3].total);
});
