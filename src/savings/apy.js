/**
 * Interest earned over any length of time from an APY or APR: pure logic, no DOM.
 *
 * APY is the effective yearly growth with interest reinvested. From it:
 *   reinvested (compounding):  earned = P × ((1 + APY)^t − 1)
 *   withdrawn as it arrives:   earned = P × ln(1 + APY) × t
 * where t is in years. The second line is what an account that pays interest
 * continuously ("in real time") gives you if you never leave the interest in.
 */

export const YEAR_DAYS = 365;

/** Length of each unit in years. A month is 1/12 of a year, a day 1/365. */
export const UNIT_YEARS = {
  second: 1 / (YEAR_DAYS * 86400),
  minute: 1 / (YEAR_DAYS * 1440),
  hour: 1 / (YEAR_DAYS * 24),
  day: 1 / YEAR_DAYS,
  week: 7 / YEAR_DAYS,
  month: 1 / 12,
  quarter: 1 / 4,
  year: 1,
};

/** Compounding periods per year for an APR; Infinity = continuous. */
export const COMPOUNDING = { continuous: Infinity, daily: 365, weekly: 52, monthly: 12, quarterly: 4, yearly: 1 };

/** Effective annual yield (as a fraction) from a rate in percent. */
export function toApy(ratePct, type = 'apy', compounding = 'daily') {
  const r = +ratePct / 100;
  if (!Number.isFinite(r)) return null;
  if (type === 'apy') return r;
  const n = COMPOUNDING[compounding] ?? 365;
  if (n === Infinity) return Math.expm1(r);
  return (1 + r / n) ** n - 1;
}

/** Nominal APR (fraction) that gives the same APY with n compoundings a year. */
export function apyToApr(apy, compounding = 'continuous') {
  const n = COMPOUNDING[compounding] ?? Infinity;
  if (n === Infinity) return Math.log1p(apy);
  return n * ((1 + apy) ** (1 / n) - 1);
}

/** Interest earned on `principal` over `years`, both ways. */
export function earned(principal, apy, years) {
  const P = +principal, t = +years;
  if (!Number.isFinite(P) || !Number.isFinite(t) || apy === null || apy <= -1) return null;
  return {
    reinvested: P * Math.expm1(t * Math.log1p(apy)),
    withdrawn: P * Math.log1p(apy) * t,
  };
}

/** Years needed to earn `target` in interest; null if it never happens. */
export function timeToEarn(principal, apy, target, reinvest = true) {
  const P = +principal, T = +target;
  if (!(P > 0) || !(T > 0) || !(apy > 0)) return null;
  const c = Math.log1p(apy);
  return reinvest ? Math.log1p(T / P) / c : T / (P * c);
}

/** Everything the calculator shows for one set of inputs. */
export function interest({ principal, ratePct, rateType = 'apy', compounding = 'daily', amount = 1, unit = 'day', reinvest = true, target }) {
  const apy = toApy(ratePct, rateType, compounding);
  const years = +amount * (UNIT_YEARS[unit] ?? NaN);
  const e = earned(principal, apy, years);
  if (!e || !(+principal >= 0)) return null;
  const pick = (x) => (reinvest ? x.reinvested : x.withdrawn);
  const periods = Object.entries(UNIT_YEARS).map(([u, y]) => {
    const p = earned(principal, apy, y);
    return { unit: u, reinvested: p.reinvested, withdrawn: p.withdrawn };
  });
  return {
    apy,
    years,
    earned: pick(e),
    reinvested: e.reinvested,
    withdrawn: e.withdrawn,
    balance: +principal + (reinvest ? e.reinvested : 0),
    // The common shortcut: APY ÷ 365 per day, no compounding.
    naive: +principal * apy * years,
    aprContinuous: apyToApr(apy, 'continuous'),
    aprDaily: apyToApr(apy, 'daily'),
    aprMonthly: apyToApr(apy, 'monthly'),
    doublingYears: apy > 0 ? Math.LN2 / Math.log1p(apy) : null,
    periods,
    timeToTarget: target ? timeToEarn(principal, apy, target, reinvest) : null,
  };
}
