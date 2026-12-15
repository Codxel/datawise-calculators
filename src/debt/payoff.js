/**
 * Debt payoff simulation: snowball, avalanche or minimums only.
 * Pure logic, no DOM. Interest accrues monthly at APR / 12.
 *
 * Each month: add interest, pay every minimum, then put the extra payment
 * (plus the minimums of debts already paid off, which roll over) on the
 * target debt: smallest balance first (snowball) or highest APR first (avalanche).
 */

export const MAX_MONTHS = 600;

export function payoff(debts, { extra = 0, strategy = 'avalanche' } = {}) {
  const list = debts
    .map((d, i) => ({ i, name: d.name || `Debt ${i + 1}`, balance: Math.max(0, +d.balance || 0), apr: Math.max(0, +d.apr || 0), min: Math.max(0, +d.minPayment || 0) }))
    .filter((d) => d.balance > 0);
  if (list.length === 0) return null;

  const budget = list.reduce((s, d) => s + d.min, 0) + Math.max(0, +extra || 0);
  const state = list.map((d) => ({ ...d, paidOffMonth: null, interestPaid: 0 }));
  let month = 0;
  let totalInterest = 0;
  let totalPaid = 0;
  const schedule = [];

  const order = () => {
    const open = state.filter((d) => d.balance > 0.005);
    if (strategy === 'snowball') return open.sort((a, b) => a.balance - b.balance || b.apr - a.apr);
    if (strategy === 'avalanche') return open.sort((a, b) => b.apr - a.apr || a.balance - b.balance);
    return open;
  };

  while (state.some((d) => d.balance > 0.005) && month < MAX_MONTHS) {
    month++;
    let available = strategy === 'minimum' ? Infinity : budget;
    for (const d of state) {
      if (d.balance <= 0.005) continue;
      const interest = (d.balance * d.apr) / 100 / 12;
      d.balance += interest;
      d.interestPaid += interest;
      totalInterest += interest;
    }
    for (const d of state) {
      if (d.balance <= 0.005) continue;
      const pay = Math.min(d.min, d.balance);
      d.balance -= pay;
      totalPaid += pay;
      if (available !== Infinity) available -= pay;
    }
    if (strategy !== 'minimum') {
      for (const d of order()) {
        if (available <= 0.005) break;
        const pay = Math.min(available, d.balance);
        d.balance -= pay;
        available -= pay;
        totalPaid += pay;
      }
    }
    for (const d of state) {
      if (d.balance <= 0.005 && d.paidOffMonth === null) { d.balance = 0; d.paidOffMonth = month; }
    }
    schedule.push(state.reduce((s, d) => s + d.balance, 0));
  }

  const done = state.every((d) => d.balance <= 0.005);
  return {
    strategy,
    months: done ? month : null,
    totalInterest,
    totalPaid,
    monthlyBudget: budget,
    debts: state.map((d) => ({ name: d.name, apr: d.apr, paidOffMonth: d.paidOffMonth, interestPaid: d.interestPaid })),
    payoffOrder: [...state].filter((d) => d.paidOffMonth).sort((a, b) => a.paidOffMonth - b.paidOffMonth).map((d) => d.name),
    schedule,
  };
}

/** Runs all three strategies for a side-by-side comparison. */
export function compareStrategies(debts, extra) {
  return {
    avalanche: payoff(debts, { extra, strategy: 'avalanche' }),
    snowball: payoff(debts, { extra, strategy: 'snowball' }),
    minimum: payoff(debts, { extra: 0, strategy: 'minimum' }),
  };
}
