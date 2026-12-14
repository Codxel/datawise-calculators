/**
 * Freelance hourly rate and take-home pay: pure logic, no DOM.
 * Taxes are a single effective rate the user enters, because real tax rules
 * depend on the country.
 */

export const PLATFORM_FEES = {
  none: { label: 'Direct clients (no platform)', pct: 0 },
  upwork: { label: 'Upwork (10% service fee)', pct: 10 },
  fiverr: { label: 'Fiverr (20% service fee)', pct: 20 },
};

const n = (v) => (Number.isFinite(+v) && +v > 0 ? +v : 0);

/**
 * Rate needed to take home a target income.
 * @param {object} r
 * @param {number} r.targetNet        Yearly income you want after tax and costs.
 * @param {number} r.taxPct           Effective tax rate on profit, in %.
 * @param {number} r.expenses         Yearly business costs (software, gear, insurance).
 * @param {number} r.hoursPerWeek     Hours you work each week.
 * @param {number} r.billablePct      Share of those hours you can bill, in %.
 * @param {number} r.weeksOff         Vacation, holidays and sick weeks per year.
 * @param {number} r.platformPct      Platform fee taken from what clients pay, in %.
 */
export function hourlyRate({ targetNet, taxPct, expenses, hoursPerWeek, billablePct, weeksOff, platformPct = 0 }) {
  const tax = Math.min(n(taxPct), 95) / 100;
  const fee = Math.min(n(platformPct), 95) / 100;
  const workingWeeks = Math.max(0, 52 - n(weeksOff));
  const billableHours = n(hoursPerWeek) * (Math.min(n(billablePct), 100) / 100) * workingWeeks;
  const grossProfit = n(targetNet) / (1 - tax);
  const revenueNeeded = grossProfit + n(expenses);
  const billed = revenueNeeded / (1 - fee);
  if (billableHours <= 0) return null;
  const rate = billed / billableHours;
  return {
    billableHours,
    workingWeeks,
    revenueNeeded,
    billed,
    platformFees: billed - revenueNeeded,
    taxes: grossProfit - n(targetNet),
    hourly: rate,
    daily: rate * 8,
    monthlyBilled: billed / 12,
  };
}

/** Hourly pay to yearly, monthly and per-paycheck amounts, before and after tax. */
export function takeHome({ hourly, hoursPerWeek, weeksPerYear = 52, taxPct }) {
  const gross = n(hourly) * n(hoursPerWeek) * n(weeksPerYear);
  const net = gross * (1 - Math.min(n(taxPct), 100) / 100);
  return {
    grossYear: gross, netYear: net,
    grossMonth: gross / 12, netMonth: net / 12,
    netBiweekly: net / 26, netWeek: net / 52,
    netHourly: n(hourly) * (1 - Math.min(n(taxPct), 100) / 100),
  };
}

/** Yearly salary to the equivalent hourly rate. */
export const salaryToHourly = (salary, hoursPerWeek = 40, weeksPerYear = 52) =>
  n(hoursPerWeek) * n(weeksPerYear) > 0 ? n(salary) / (n(hoursPerWeek) * n(weeksPerYear)) : 0;
