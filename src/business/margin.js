/**
 * Profit margin, markup and break-even: pure logic, no DOM.
 * margin = profit / price, markup = profit / cost.
 */

const num = (v) => (v === '' || v === null || v === undefined || !Number.isFinite(+v) ? null : +v);

/**
 * Solve from any two of cost, price, margin % and markup %.
 * Priority when more are given: cost+price, then cost+margin, cost+markup,
 * price+margin, price+markup.
 */
export function solve({ cost, price, marginPct, markupPct }) {
  let c = num(cost), p = num(price);
  const m = num(marginPct), k = num(markupPct);
  if (c !== null && p !== null) { /* both known */ }
  else if (c !== null && m !== null) { if (m >= 100) return null; p = c / (1 - m / 100); }
  else if (c !== null && k !== null) { p = c * (1 + k / 100); }
  else if (p !== null && m !== null) { c = p * (1 - m / 100); }
  else if (p !== null && k !== null) { if (k <= -100) return null; c = p / (1 + k / 100); }
  else return null;
  const profit = p - c;
  return {
    cost: c,
    price: p,
    profit,
    marginPct: p !== 0 ? (profit / p) * 100 : null,
    markupPct: c !== 0 ? (profit / c) * 100 : null,
  };
}

export const marginToMarkup = (m) => (m >= 100 ? Infinity : (m / (100 - m)) * 100);
export const markupToMargin = (k) => (k <= -100 ? -Infinity : (k / (100 + k)) * 100);

/** Units and revenue needed to cover fixed costs. */
export function breakEven({ fixedCosts, pricePerUnit, variableCostPerUnit, targetProfit = 0 }) {
  const contribution = +pricePerUnit - +variableCostPerUnit;
  if (!(contribution > 0)) return null;
  const units = (+fixedCosts + (+targetProfit || 0)) / contribution;
  return {
    contribution,
    contributionRatio: contribution / +pricePerUnit,
    units: Math.ceil(units - 1e-9),
    revenue: Math.ceil(units - 1e-9) * +pricePerUnit,
  };
}
