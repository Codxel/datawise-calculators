/**
 * A/B test math for conversion rates: pure logic, no DOM.
 * - Significance: two-proportion z-test (pooled standard error), two-sided.
 * - Sample size: normal approximation for two independent proportions.
 */
import { normCdf, normInv } from './normal.js';

/**
 * @param {object} t
 * @param {number} t.visitorsA  @param {number} t.conversionsA
 * @param {number} t.visitorsB  @param {number} t.conversionsB
 * @param {number} [t.confidence=95] Confidence level in %.
 */
export function significance({ visitorsA, conversionsA, visitorsB, conversionsB, confidence = 95 }) {
  const nA = +visitorsA, nB = +visitorsB, xA = +conversionsA, xB = +conversionsB;
  if (!(nA > 0 && nB > 0) || xA < 0 || xB < 0 || xA > nA || xB > nB) return null;
  const pA = xA / nA;
  const pB = xB / nB;
  const pooled = (xA + xB) / (nA + nB);
  const sePooled = Math.sqrt(pooled * (1 - pooled) * (1 / nA + 1 / nB));
  const z = sePooled > 0 ? (pB - pA) / sePooled : 0;
  const pValue = sePooled > 0 ? 2 * (1 - normCdf(Math.abs(z))) : 1;
  const alpha = 1 - confidence / 100;
  // Unpooled standard error for the interval of the difference.
  const se = Math.sqrt((pA * (1 - pA)) / nA + (pB * (1 - pB)) / nB);
  const zc = normInv(1 - alpha / 2);
  const diff = pB - pA;
  return {
    pA, pB, diff,
    lift: pA > 0 ? diff / pA : null,
    z, pValue,
    significant: pValue < alpha,
    ciLow: diff - zc * se,
    ciHigh: diff + zc * se,
  };
}

/**
 * Visitors needed per variant to detect a relative lift.
 * @param {object} s
 * @param {number} s.baselinePct     Current conversion rate, in %.
 * @param {number} s.liftPct         Minimum relative lift to detect, in % (10 = 10% better).
 * @param {number} [s.confidence=95] In %.
 * @param {number} [s.power=80]      In %.
 * @param {number} [s.variants=2]    Number of groups including control.
 * @param {number} [s.dailyVisitors] Optional, to estimate the duration.
 */
export function sampleSize({ baselinePct, liftPct, confidence = 95, power = 80, variants = 2, dailyVisitors = 0 }) {
  const p1 = +baselinePct / 100;
  const p2 = p1 * (1 + +liftPct / 100);
  if (!(p1 > 0 && p1 < 1) || !(p2 > 0 && p2 < 1) || p1 === p2) return null;
  const za = normInv(1 - (1 - confidence / 100) / 2);
  const zb = normInv(power / 100);
  const pBar = (p1 + p2) / 2;
  const num = za * Math.sqrt(2 * pBar * (1 - pBar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2));
  const perVariant = Math.ceil((num * num) / ((p2 - p1) ** 2));
  const total = perVariant * Math.max(2, +variants || 2);
  return {
    p1, p2, perVariant, total,
    days: +dailyVisitors > 0 ? Math.ceil(total / +dailyVisitors) : null,
  };
}
