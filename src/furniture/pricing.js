/**
 * Custom furniture job pricing: pure logic, no DOM.
 *
 * Price is set from a target *margin* (share of the price that is profit),
 * not a markup: price = cost / (1 - margin).
 */

export const MAX_MARGIN = 0.9;
export const PRICE_ROUNDING = 5;

/**
 * @param {object} job
 * @param {number} job.sheets         Sheets of plywood / MDF.
 * @param {number} job.sheetPrice     Price per sheet.
 * @param {number} job.boards         Boards / moldings.
 * @param {number} job.boardPrice     Price per board.
 * @param {number} job.hardware       Hardware, finish and supplies (no waste applied).
 * @param {number} job.wastePct       Waste allowance on sheet goods and boards, in %.
 * @param {number} job.outside        Outside services (glass, delivery...).
 * @param {number} job.hours          Total labor hours.
 * @param {number} job.rate           Labor rate per hour.
 * @param {number} job.overheadPerHour Shop overhead per labor hour.
 * @param {number} job.marginPct      Target margin on price, in %.
 * @param {number} job.taxPct         Sales tax, in %.
 * @param {number} job.depositPct     Deposit, in % of the total to the customer.
 */
export function priceJob(job) {
  const n = (v) => (Number.isFinite(+v) ? +v : 0);

  const materials =
    (n(job.sheets) * n(job.sheetPrice) + n(job.boards) * n(job.boardPrice)) *
      (1 + n(job.wastePct) / 100) +
    n(job.hardware);
  const outside = n(job.outside);
  const labor = n(job.hours) * n(job.rate);
  const overhead = n(job.hours) * n(job.overheadPerHour);
  const cost = materials + outside + labor + overhead;

  const margin = Math.min(Math.max(n(job.marginPct) / 100, 0), MAX_MARGIN);
  const price = Math.ceil(cost / (1 - margin) / PRICE_ROUNDING) * PRICE_ROUNDING;
  const tax = (price * n(job.taxPct)) / 100;
  const total = price + tax;
  const deposit = (total * n(job.depositPct)) / 100;
  const profit = price - cost;

  return {
    materials,
    outside,
    labor,
    overhead,
    cost,
    price,
    tax,
    total,
    deposit,
    balance: total - deposit,
    profit,
    effectiveMargin: price > 0 ? profit / price : 0,
    profitPerHour: n(job.hours) > 0 ? profit / n(job.hours) : null,
    depositCoversMaterials: deposit >= materials + outside,
  };
}

/** Markup that gives the same price as a margin: m / (1 - m). */
export function marginToMarkup(marginPct) {
  const m = marginPct / 100;
  return m >= 1 ? Infinity : (m / (1 - m)) * 100;
}
