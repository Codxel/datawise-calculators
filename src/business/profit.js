/**
 * Monthly profit of a small business from daily sales and its costs: pure logic, no DOM.
 *
 *   revenue  = sales per day × average sale × days open
 *   variable = revenue × (cost of goods % + commissions % + card fees %)
 *   labor    = staff hours per day × hourly wage × days open
 *   profit   = revenue − variable − labor − rent − other fixed costs
 * Profit is before the owner's own pay and income tax.
 */

/**
 * Example inputs for common businesses, in US dollars. They are starting
 * points to edit, not averages; see the page notes for the sources behind them.
 */
export const PRESETS = {
  coffee: { volume: 230, ticket: 7, days: 30, cogsPct: 32, commissionPct: 0, cardPct: 2.6, staffHours: 30, wage: 16, rent: 5500, otherFixed: 5000, startup: 150000, ownerHours: 50 },
  foodTruck: { volume: 90, ticket: 13, days: 22, cogsPct: 33, commissionPct: 0, cardPct: 2.7, staffHours: 16, wage: 18, rent: 1200, otherFixed: 3500, startup: 90000, ownerHours: 55 },
  restaurant: { volume: 180, ticket: 25, days: 30, cogsPct: 31, commissionPct: 0, cardPct: 2.6, staffHours: 90, wage: 17, rent: 9000, otherFixed: 18000, startup: 350000, ownerHours: 60 },
  bakery: { volume: 150, ticket: 9, days: 28, cogsPct: 28, commissionPct: 0, cardPct: 2.6, staffHours: 32, wage: 16, rent: 4000, otherFixed: 4500, startup: 120000, ownerHours: 55 },
  laundromat: { volume: 120, ticket: 6, days: 30, cogsPct: 22, commissionPct: 0, cardPct: 1, staffHours: 12, wage: 15, rent: 4500, otherFixed: 3000, startup: 300000, ownerHours: 20 },
  vending: { volume: 40, ticket: 2, days: 30, cogsPct: 50, commissionPct: 15, cardPct: 3, staffHours: 0, wage: 0, rent: 0, otherFixed: 250, startup: 25000, ownerHours: 10 },
  carWash: { volume: 150, ticket: 12, days: 30, cogsPct: 12, commissionPct: 0, cardPct: 2.6, staffHours: 30, wage: 15, rent: 8000, otherFixed: 6000, startup: 400000, ownerHours: 40 },
  salon: { volume: 25, ticket: 55, days: 26, cogsPct: 10, commissionPct: 40, cardPct: 2.6, staffHours: 8, wage: 15, rent: 4000, otherFixed: 3000, startup: 80000, ownerHours: 45 },
  cleaning: { volume: 6, ticket: 150, days: 22, cogsPct: 5, commissionPct: 0, cardPct: 2.9, staffHours: 18, wage: 20, rent: 0, otherFixed: 3000, startup: 10000, ownerHours: 45 },
  retail: { volume: 80, ticket: 35, days: 30, cogsPct: 55, commissionPct: 0, cardPct: 2.6, staffHours: 24, wage: 15, rent: 6000, otherFixed: 7000, startup: 150000, ownerHours: 50 },
  convenience: { volume: 300, ticket: 9, days: 30, cogsPct: 72, commissionPct: 0, cardPct: 2.2, staffHours: 24, wage: 14, rent: 3500, otherFixed: 3000, startup: 80000, ownerHours: 60 },
};

const n = (v) => (Number.isFinite(+v) && v !== '' && v !== null ? +v : 0);

export function businessProfit(input) {
  const volume = n(input.volume), ticket = n(input.ticket), days = n(input.days);
  const revenue = volume * ticket * days;
  const cogs = revenue * n(input.cogsPct) / 100;
  const commissions = revenue * n(input.commissionPct) / 100;
  const cardFees = revenue * n(input.cardPct) / 100;
  const labor = n(input.staffHours) * n(input.wage) * days;
  const rent = n(input.rent);
  const otherFixed = n(input.otherFixed);
  const variableShare = (n(input.cogsPct) + n(input.commissionPct) + n(input.cardPct)) / 100;
  const costs = cogs + commissions + cardFees + labor + rent + otherFixed;
  const profit = revenue - costs;
  const taxPct = n(input.taxPct);
  const afterTax = profit - Math.max(0, profit) * taxPct / 100;
  const ownerHoursMonth = n(input.ownerHours) * 52 / 12;
  // Labor is paid per day open, so it is fixed with respect to sales volume.
  const contributionPerSale = ticket * (1 - variableShare);
  const breakEvenVolume = contributionPerSale > 0 && days > 0 ? (labor + rent + otherFixed) / (days * contributionPerSale) : null;
  const startup = n(input.startup);
  return {
    revenue,
    cogs,
    commissions,
    cardFees,
    labor,
    rent,
    otherFixed,
    costs,
    profit,
    margin: revenue > 0 ? profit / revenue : null,
    yearly: profit * 12,
    afterTaxMonthly: afterTax,
    afterTaxYearly: afterTax * 12,
    ownerHourly: ownerHoursMonth > 0 ? afterTax / ownerHoursMonth : null,
    breakEvenVolume,
    paybackMonths: startup > 0 && afterTax > 0 ? startup / afterTax : null,
  };
}

/** Profit at sales volume changed by each fraction in `steps` (e.g. -0.2 = 20% fewer sales). */
export function sensitivity(input, steps = [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3]) {
  return steps.map((s) => {
    const volume = n(input.volume) * (1 + s);
    return { change: s, volume, ...businessProfit({ ...input, volume }) };
  });
}
