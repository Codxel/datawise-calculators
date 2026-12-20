/**
 * Creator earnings on TikTok, Twitch and Kick: pure logic, no DOM.
 * Every rate is an input with a default, because the platforms change them and
 * most are not published. The defaults are documented on each page.
 */

const n = (v) => (Number.isFinite(+v) && v !== '' && v !== null ? +v : 0);

export const TIKTOK = {
  rpmLow: 0.4, // $ per 1,000 qualified views, Creator Rewards Program, creator reports
  rpmHigh: 1.0,
  diamondValue: 0.005, // $ a creator gets per LIVE diamond (about 200 diamonds = $1)
};

/** TikTok: Creator Rewards on qualified views, LIVE gifts, and brand deals. */
export function tiktokEarnings(i) {
  const qualified = n(i.views) * n(i.qualifiedPct) / 100;
  const rewardsLow = qualified / 1000 * n(i.rpmLow);
  const rewardsHigh = qualified / 1000 * n(i.rpmHigh);
  const live = n(i.diamonds) * n(i.diamondValue ?? TIKTOK.diamondValue);
  const deals = n(i.sponsoredPosts) * n(i.postPrice);
  return {
    qualified,
    rewardsLow,
    rewardsHigh,
    live,
    deals,
    monthlyLow: rewardsLow + live + deals,
    monthlyHigh: rewardsHigh + live + deals,
    yearlyLow: (rewardsLow + live + deals) * 12,
    yearlyHigh: (rewardsHigh + live + deals) * 12,
  };
}

export const TWITCH = {
  tierPrice: { 1: 4.99, 2: 9.99, 3: 24.99 }, // US prices; many countries pay less
  bitValue: 0.01, // creators get $0.01 per Bit cheered
  adRate: 3, // $ per 1,000 ad impressions to the creator: an estimate, Twitch does not publish it
};

/** Twitch: subscriptions (incl. Prime), Bits and ads for one month. */
export function twitchEarnings(i) {
  const split = n(i.splitPct) / 100;
  const subs = {
    tier1: n(i.tier1) * TWITCH.tierPrice[1] * split,
    tier2: n(i.tier2) * TWITCH.tierPrice[2] * split,
    tier3: n(i.tier3) * TWITCH.tierPrice[3] * split,
    // Prime Gaming subs are paid roughly like a Tier 1 sub at the creator's split (US).
    prime: n(i.prime) * TWITCH.tierPrice[1] * split,
  };
  const subsTotal = subs.tier1 + subs.tier2 + subs.tier3 + subs.prime;
  const bits = n(i.bits) * TWITCH.bitValue;
  // 30-second ads: two impressions per ad minute per viewer who sees ads.
  const impressions = n(i.avgViewers) * n(i.hours) * n(i.adMinutes) * 2 * n(i.adViewersPct) / 100;
  const ads = impressions / 1000 * n(i.adRate);
  const monthly = subsTotal + bits + ads;
  return { subs, subsTotal, bits, impressions, ads, monthly, yearly: monthly * 12 };
}

export const KICK = {
  subPrice: 5, // a Kick subscription
  subShare: 95, // % the creator keeps
  tipFeePct: 3, // payment processing on tips, roughly
  partnerHourly: 16, // reported starting hourly rate for Kick Partners
};

/** Kick: subscriptions at a 95/5 split, tips, and the Partner Program hourly incentive. */
export function kickEarnings(i) {
  const subs = n(i.subs) * n(i.subPrice) * n(i.subShare) / 100;
  const tips = n(i.tips) * (1 - n(i.tipFeePct) / 100);
  const partner = i.partner ? n(i.hours) * n(i.partnerHourly) : 0;
  const monthly = subs + tips + partner;
  return { subs, tips, partner, monthly, yearly: monthly * 12 };
}

/** What the same subscribers earn on each platform's standard split. */
export function subComparison(subCount) {
  const s = n(subCount);
  return [
    { platform: 'Kick (95%)', perSub: KICK.subPrice * 0.95, total: s * KICK.subPrice * 0.95 },
    { platform: 'Twitch Plus top level (70%)', perSub: TWITCH.tierPrice[1] * 0.7, total: s * TWITCH.tierPrice[1] * 0.7 },
    { platform: 'Twitch Plus (60%)', perSub: TWITCH.tierPrice[1] * 0.6, total: s * TWITCH.tierPrice[1] * 0.6 },
    { platform: 'Twitch standard (50%)', perSub: TWITCH.tierPrice[1] * 0.5, total: s * TWITCH.tierPrice[1] * 0.5 },
  ];
}
