import { PRESETS, businessProfit, sensitivity } from './profit.js';
import { $, bindForm, readForm, formatAmount, formatNumber, pageLang, renderRows, escapeHtml } from '../shared/dom.js';

const lang = pageLang();

const TYPES = {
  en: {
    coffee: ['Coffee shop', 'Customers per day', 'Average ticket ($)'],
    foodTruck: ['Food truck', 'Customers per day', 'Average ticket ($)'],
    restaurant: ['Restaurant', 'Diners per day', 'Average spend per diner ($)'],
    bakery: ['Bakery', 'Customers per day', 'Average ticket ($)'],
    laundromat: ['Laundromat', 'Washer loads per day', 'Average spend per load, wash and dry ($)'],
    vending: ['Vending machines', 'Items sold per day, all machines', 'Average price per item ($)'],
    carWash: ['Car wash', 'Cars washed per day', 'Average price per wash ($)'],
    salon: ['Hair or beauty salon', 'Clients per day', 'Average service ticket ($)'],
    cleaning: ['Cleaning service', 'Jobs per day', 'Average price per job ($)'],
    retail: ['Retail store', 'Customers per day', 'Average ticket ($)'],
    convenience: ['Convenience store', 'Customers per day', 'Average ticket ($)'],
  },
  es: {
    coffee: ['Cafetería', 'Clientes por día', 'Ticket promedio'],
    foodTruck: ['Food truck o carrito de comida', 'Clientes por día', 'Ticket promedio'],
    restaurant: ['Restaurante', 'Comensales por día', 'Gasto promedio por comensal'],
    bakery: ['Panadería o pastelería', 'Clientes por día', 'Ticket promedio'],
    laundromat: ['Lavandería', 'Cargas de lavado por día', 'Gasto promedio por carga, lavado y secado'],
    vending: ['Máquinas expendedoras', 'Productos vendidos por día, todas las máquinas', 'Precio promedio por producto'],
    carWash: ['Lavadero de autos', 'Autos lavados por día', 'Precio promedio por lavado'],
    salon: ['Peluquería o salón de belleza', 'Clientes por día', 'Ticket promedio por servicio'],
    cleaning: ['Servicio de limpieza', 'Trabajos por día', 'Precio promedio por trabajo'],
    retail: ['Tienda de ropa o regalos', 'Clientes por día', 'Ticket promedio'],
    convenience: ['Tienda de barrio o minimarket', 'Clientes por día', 'Ticket promedio'],
  },
}[lang];

const T = {
  en: {
    loss: (p, be) => `At these numbers the business loses ${p} a month. It needs about ${be} sales a day to break even.`,
    thin: (p, m) => `It makes ${p} a month, a ${m} margin, before your own pay. Thin: a slow month wipes it out.`,
    ok: (p, m, y) => `It makes ${p} a month, a ${m} margin, or ${y} a year before your own pay and income tax.`,
    rows: {
      revenue: 'Sales (revenue)', cogs: 'Cost of goods and supplies', commissions: 'Commissions and royalties', card: 'Card and payment fees',
      labor: 'Staff wages', rent: 'Rent', other: 'Other fixed costs', profit: 'Profit before owner pay and tax',
      afterTax: 'Profit after income tax, per month', yearly: 'Profit after income tax, per year',
      be: 'Break-even sales per day', payback: 'Months to earn back the startup cost', never: 'not at this profit',
    },
    change: (c) => (c === 0 ? 'Your numbers' : `${c > 0 ? '+' : ''}${Math.round(c * 100)}% sales`),
  },
  es: {
    loss: (p, be) => `Con estos números el negocio pierde ${p} al mes. Necesita unas ${be} ventas por día para no perder.`,
    thin: (p, m) => `Gana ${p} al mes, un margen de ${m}, antes de tu propio sueldo. Es poco: un mes flojo lo borra.`,
    ok: (p, m, y) => `Gana ${p} al mes, un margen de ${m}, o ${y} al año antes de tu propio sueldo e impuestos.`,
    rows: {
      revenue: 'Ventas (ingresos)', cogs: 'Costo de mercadería e insumos', commissions: 'Comisiones y regalías', card: 'Comisiones de tarjeta y cobro',
      labor: 'Sueldos del personal', rent: 'Alquiler', other: 'Otros costos fijos', profit: 'Ganancia antes de tu sueldo e impuestos',
      afterTax: 'Ganancia después de impuestos, por mes', yearly: 'Ganancia después de impuestos, por año',
      be: 'Ventas por día para no perder', payback: 'Meses para recuperar la inversión', never: 'no con esta ganancia',
    },
    change: (c) => (c === 0 ? 'Tus números' : `${c > 0 ? '+' : ''}${Math.round(c * 100)}% ventas`),
  },
}[lang];

const form = $('biz-form');
const typeSelect = $('bizType');
typeSelect.innerHTML = Object.entries(TYPES).map(([k, [label]]) => `<option value="${k}">${escapeHtml(label)}</option>`).join('');
typeSelect.value = form.dataset.preset && PRESETS[form.dataset.preset] ? form.dataset.preset : 'coffee';

function applyPreset() {
  const key = typeSelect.value;
  const p = PRESETS[key];
  for (const [field, value] of Object.entries(p)) if ($(field)) $(field).value = value;
  $('volume-label').textContent = TYPES[key][1];
  $('ticket-label').textContent = TYPES[key][2];
}
typeSelect.addEventListener('change', applyPreset);
applyPreset();

const money = (v) => formatAmount(v, lang, 0);
const pct = (f) => (f === null || !Number.isFinite(f) ? '-' : `${formatNumber(f * 100, 1)}%`);

function update() {
  const f = readForm(form);
  const r = businessProfit(f);
  const v = $('biz-verdict');
  const be = r.breakEvenVolume === null ? '-' : formatNumber(Math.ceil(r.breakEvenVolume));
  if (r.profit < 0) { v.className = 'verdict bad'; v.textContent = T.loss(money(-r.profit), be); }
  else if (r.margin !== null && r.margin < 0.05) { v.className = 'verdict warn'; v.textContent = T.thin(money(r.profit), pct(r.margin)); }
  else { v.className = 'verdict'; v.textContent = T.ok(money(r.profit), pct(r.margin), money(r.yearly)); }

  $('profit').textContent = money(r.profit);
  $('revenue').textContent = money(r.revenue);
  $('margin').textContent = pct(r.margin);
  $('hourly').textContent = r.ownerHourly === null ? '-' : formatAmount(r.ownerHourly, lang, 2);

  const share = (x) => (r.revenue > 0 ? ` (${pct(x / r.revenue)})` : '');
  const R = T.rows;
  const rows = [
    [R.revenue, money(r.revenue)],
    [R.cogs + share(r.cogs), `− ${money(r.cogs)}`],
  ];
  if (r.commissions) rows.push([R.commissions + share(r.commissions), `− ${money(r.commissions)}`]);
  rows.push(
    [R.card + share(r.cardFees), `− ${money(r.cardFees)}`],
    [R.labor + share(r.labor), `− ${money(r.labor)}`],
    [R.rent + share(r.rent), `− ${money(r.rent)}`],
    [R.other + share(r.otherFixed), `− ${money(r.otherFixed)}`],
    [R.profit, money(r.profit), true],
  );
  if (+f.taxPct > 0) rows.push([R.afterTax, money(r.afterTaxMonthly)]);
  rows.push(
    [R.yearly, money(r.afterTaxYearly)],
    [R.be, be],
    [R.payback, r.paybackMonths === null ? R.never : formatNumber(Math.ceil(r.paybackMonths))],
  );
  renderRows($('biz-rows'), rows);

  $('sens-rows').innerHTML = sensitivity(f)
    .map((s) => `<tr${s.change === 0 ? ' class="best"' : ''}><td>${escapeHtml(T.change(s.change))}</td><td class="num">${escapeHtml(formatNumber(Math.round(s.volume * 10) / 10, Math.round(s.volume * 10) % 10 ? 1 : 0))}</td><td class="num">${escapeHtml(money(s.revenue))}</td><td class="num">${escapeHtml(money(s.profit))}</td><td class="num">${escapeHtml(pct(s.margin))}</td></tr>`)
    .join('');
}

bindForm(form, update);
