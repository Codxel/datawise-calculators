/**
 * CPM and creator earnings: pure logic, no DOM.
 * CPM = cost per 1,000 impressions. RPM = creator revenue per 1,000 views.
 */

const num = (v) => (v === '' || v === null || v === undefined || !Number.isFinite(+v) ? null : +v);

/** Solves the missing one of cost, impressions and CPM. Clicks are optional. */
export function solveCpm({ cost, impressions, cpm, clicks }) {
  let c = num(cost), i = num(impressions), m = num(cpm);
  if (c !== null && i !== null && i > 0) m = (c / i) * 1000;
  else if (c !== null && m !== null && m > 0) i = (c / m) * 1000;
  else if (i !== null && m !== null) c = (i * m) / 1000;
  else return null;
  const k = num(clicks);
  return {
    cost: c, impressions: i, cpm: m,
    ctr: k !== null && i > 0 ? k / i : null,
    cpc: k !== null && k > 0 ? c / k : null,
  };
}

/**
 * Typical YouTube long-form RPM ranges in USD by niche (creator share, after
 * YouTube's 45% cut), summarized from public creator reports in 2025-2026.
 * Real numbers vary a lot with audience country, season and video length.
 */
export const NICHES = {
  finance: { label: 'Personal finance, investing, business', low: 8, high: 20 },
  tech: { label: 'Tech, software, AI', low: 4, high: 10 },
  education: { label: 'Education, how-to', low: 3, high: 8 },
  health: { label: 'Health and fitness', low: 3, high: 7 },
  travel: { label: 'Travel and food', low: 2, high: 6 },
  lifestyle: { label: 'Lifestyle, vlogs', low: 1.5, high: 4 },
  entertainment: { label: 'Entertainment, comedy', low: 1, high: 3 },
  gaming: { label: 'Gaming', low: 1, high: 3 },
  music: { label: 'Music', low: 0.5, high: 2 },
};

export const SHORTS_RPM = { low: 0.03, high: 0.08 };

export function youtubeEarnings({ monthlyViews, rpmLow, rpmHigh, shortsViews = 0, shortsRpmLow = SHORTS_RPM.low, shortsRpmHigh = SHORTS_RPM.high }) {
  const v = Math.max(0, +monthlyViews || 0) / 1000;
  const s = Math.max(0, +shortsViews || 0) / 1000;
  const low = v * (+rpmLow || 0) + s * (+shortsRpmLow || 0);
  const high = v * (+rpmHigh || 0) + s * (+shortsRpmHigh || 0);
  return { monthlyLow: low, monthlyHigh: high, yearlyLow: low * 12, yearlyHigh: high * 12, perVideoNote: null };
}
