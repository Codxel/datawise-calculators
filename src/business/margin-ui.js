import { solve, marginToMarkup, breakEven } from './margin.js';
import { $, bindForm, readForm, formatAmount, formatNumber, pageLang, renderRows } from '../shared/dom.js';

const lang = pageLang();
const T = {
  en: {
    need: 'Enter the cost and one more value.',
    loss: (m) => `This price loses money: the margin is ${m}.`,
    ok: (price, m, k) => `Sell at ${price} for a ${m} margin, which is a ${k} markup on cost.`,
    rows: ['Cost', 'Price', 'Profit per unit', 'Margin (profit ÷ price)', 'Markup (profit ÷ cost)'],
    beNeed: 'The price must be higher than the variable cost per unit.',
    beRows: ['Contribution per unit', 'Contribution ratio', 'Units to break even', 'Revenue to break even'],
    unitsTarget: 'Units for your target profit',
  },
  es: {
    need: 'Escribe el costo y otro valor.',
    loss: (m) => `Con este precio pierdes dinero: el margen es ${m}.`,
    ok: (price, m, k) => `Vende a ${price} para un margen de ${m}, que es un markup de ${k} sobre el costo.`,
    rows: ['Costo', 'Precio', 'Ganancia por unidad', 'Margen (ganancia ÷ precio)', 'Markup (ganancia ÷ costo)'],
    beNeed: 'El precio debe ser mayor que el costo variable por unidad.',
    beRows: ['Contribución por unidad', 'Razón de contribución', 'Unidades para no perder', 'Ventas para no perder'],
    unitsTarget: 'Unidades para tu ganancia meta',
  },
}[lang];

const pct = (v) => (v === null || !Number.isFinite(v) ? '-' : `${formatNumber(v, 1)}%`);
const money = (v) => formatAmount(v, lang, 2);

function updateMargin() {
  const f = readForm($('margin-form'));
  const input = { cost: f.cost };
  if (f.known === 'price') input.price = f.knownValue;
  if (f.known === 'margin') input.marginPct = f.knownValue;
  if (f.known === 'markup') input.markupPct = f.knownValue;
  const r = f.cost === '' || f.knownValue === '' ? null : solve(input);
  const v = $('margin-verdict');
  if (!r) {
    v.className = 'verdict warn';
    v.textContent = T.need;
    ['price', 'profit', 'marginOut', 'markupOut'].forEach((id) => { $(id).textContent = '-'; });
    $('margin-rows').innerHTML = '';
    return;
  }
  v.className = r.profit < 0 ? 'verdict bad' : 'verdict';
  v.textContent = r.profit < 0 ? T.loss(pct(r.marginPct)) : T.ok(money(r.price), pct(r.marginPct), pct(r.markupPct));
  $('price').textContent = money(r.price);
  $('profit').textContent = money(r.profit);
  $('marginOut').textContent = pct(r.marginPct);
  $('markupOut').textContent = pct(r.markupPct);
  renderRows($('margin-rows'), [
    [T.rows[0], money(r.cost)], [T.rows[1], money(r.price)], [T.rows[2], money(r.profit), true],
    [T.rows[3], pct(r.marginPct)], [T.rows[4], pct(r.markupPct)],
  ]);
}

function updateBreakEven() {
  const f = readForm($('be-form'));
  const r = breakEven(f);
  if (!r) {
    $('be-units').textContent = '-';
    $('be-revenue').textContent = '-';
    $('be-rows').innerHTML = `<tr><td colspan="2">${T.beNeed}</td></tr>`;
    return;
  }
  $('be-units').textContent = formatNumber(r.units);
  $('be-revenue').textContent = formatAmount(r.revenue, lang, 0);
  const rows = [[T.beRows[0], money(r.contribution)], [T.beRows[1], pct(r.contributionRatio * 100)], [T.beRows[2], formatNumber(r.units), true], [T.beRows[3], formatAmount(r.revenue, lang, 0)]];
  if (+f.targetProfit > 0) {
    const t = breakEven({ ...f });
    const base = breakEven({ ...f, targetProfit: 0 });
    rows[2] = [T.beRows[2], formatNumber(base.units), true];
    rows[3] = [T.beRows[3], formatAmount(base.revenue, lang, 0)];
    rows.push([T.unitsTarget, formatNumber(t.units)]);
  }
  renderRows($('be-rows'), rows);
}

// Margin to markup reference table.
$('convert-rows').innerHTML = [10, 15, 20, 25, 30, 33.3, 40, 50, 60, 70]
  .map((m) => `<tr><td>${pct(m)}</td><td>${pct(marginToMarkup(m))}</td></tr>`)
  .join('');

bindForm($('margin-form'), updateMargin);
bindForm($('be-form'), updateBreakEven);
