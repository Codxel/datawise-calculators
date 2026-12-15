import { compareStrategies } from './payoff.js';
import { $, bindForm, readForm, formatAmount, formatNumber, pageLang, escapeHtml } from '../shared/dom.js';

const lang = pageLang();
const T = {
  en: {
    name: 'Name', balance: 'Balance', apr: 'APR %', min: 'Minimum', remove: 'Remove',
    defaults: [['Credit card', 6500, 24.9, 160], ['Car loan', 11000, 7.5, 290], ['Store card', 1200, 19.9, 40]],
    newDebt: (i) => `Debt ${i}`,
    strategies: { avalanche: 'Avalanche (highest APR first)', snowball: 'Snowball (smallest balance first)', minimum: 'Minimum payments only' },
    never: 'Never', months: (m) => `${m} months`, years: (m) => `${Math.floor(m / 12)} yr ${m % 12} mo`,
    noDebts: 'Add at least one debt with a balance.',
    neverMsg: 'The payments do not cover the interest, so the debt never goes away. Raise the extra payment.',
    winner: (name, months, saved) => `${name} clears everything in ${months} and saves ${saved} in interest compared with minimums only.`,
    same: (months) => `Both strategies finish in ${months} with nearly the same interest. Pick the one that keeps you motivated.`,
    order: 'Payoff order',
    paidMonth: (m) => `month ${m}`,
  },
  es: {
    name: 'Nombre', balance: 'Saldo', apr: 'Interés anual %', min: 'Pago mínimo', remove: 'Quitar',
    defaults: [['Tarjeta de crédito', 6500, 24.9, 160], ['Préstamo del auto', 11000, 7.5, 290], ['Tarjeta de tienda', 1200, 19.9, 40]],
    newDebt: (i) => `Deuda ${i}`,
    strategies: { avalanche: 'Avalancha (mayor interés primero)', snowball: 'Bola de nieve (menor saldo primero)', minimum: 'Solo pagos mínimos' },
    never: 'Nunca', months: (m) => `${m} meses`, years: (m) => `${Math.floor(m / 12)} años ${m % 12} meses`,
    noDebts: 'Agrega al menos una deuda con saldo.',
    neverMsg: 'Los pagos no alcanzan para cubrir el interés y la deuda nunca se termina. Sube el pago extra.',
    winner: (name, months, saved) => `${name} termina todo en ${months} y ahorra ${saved} de interés frente a pagar solo mínimos.`,
    same: (months) => `Las dos estrategias terminan en ${months} con casi el mismo interés. Elige la que te mantenga motivado.`,
    order: 'Orden de pago',
    paidMonth: (m) => `mes ${m}`,
  },
}[lang];

const money = (v) => formatAmount(v, lang, 0);
const span = (m) => (m === null ? T.never : m >= 24 ? T.years(m) : T.months(m));
const rows = $('debt-rows');
let count = 0;

function addRow([name, balance, apr, min] = [T.newDebt(count + 1), '', '', '']) {
  count++;
  const row = document.createElement('div');
  row.className = 'debt-row';
  row.innerHTML = `
    <div class="field"><label>${T.name}</label><input data-k="name" type="text" value="${escapeHtml(name)}"></div>
    <div class="field"><label>${T.balance}</label><input data-k="balance" type="number" min="0" step="0.01" value="${balance}"></div>
    <div class="field"><label>${T.apr}</label><input data-k="apr" type="number" min="0" step="0.1" value="${apr}"></div>
    <div class="field"><label>${T.min}</label><input data-k="minPayment" type="number" min="0" step="0.01" value="${min}"></div>
    <button type="button" class="icon-btn" aria-label="${T.remove}">×</button>`;
  row.querySelector('button').addEventListener('click', () => { row.remove(); update(); });
  rows.appendChild(row);
}

function readDebts() {
  return [...rows.querySelectorAll('.debt-row')].map((row) => {
    const d = {};
    row.querySelectorAll('input').forEach((el) => { d[el.dataset.k] = el.type === 'number' ? +el.value : el.value; });
    return d;
  });
}

function update() {
  const f = readForm($('debt-form'));
  const res = compareStrategies(readDebts(), f.extra);
  const v = $('debt-verdict');
  if (!res.avalanche) {
    v.className = 'verdict warn';
    v.textContent = T.noDebts;
    $('strategy-rows').innerHTML = '';
    ['debt-free', 'interest', 'budget'].forEach((id) => { $(id).textContent = '-'; });
    $('order').textContent = '';
    return;
  }
  const chosen = res[f.strategy] ?? res.avalanche;
  $('debt-free').textContent = span(chosen.months);
  $('interest').textContent = chosen.months === null ? '-' : money(chosen.totalInterest);
  $('budget').textContent = money(chosen.monthlyBudget);

  const best = res.avalanche.totalInterest <= res.snowball.totalInterest ? 'avalanche' : 'snowball';
  if (res[best].months === null) {
    v.className = 'verdict bad';
    v.textContent = T.neverMsg;
  } else if (Math.abs(res.avalanche.totalInterest - res.snowball.totalInterest) < 1 && res.avalanche.months === res.snowball.months) {
    v.className = 'verdict';
    v.textContent = T.same(span(res[best].months));
  } else {
    v.className = 'verdict';
    const saved = res.minimum.months === null ? null : res.minimum.totalInterest - res[best].totalInterest;
    v.textContent = T.winner(T.strategies[best].split(' (')[0], span(res[best].months), saved === null ? '-' : money(saved));
  }

  $('strategy-rows').innerHTML = ['avalanche', 'snowball', 'minimum']
    .map((k) => {
      const r = res[k];
      return `<tr${k === f.strategy ? ' class="best"' : ''}><td>${T.strategies[k]}</td><td class="num">${span(r.months)}</td><td class="num">${r.months === null ? '-' : money(r.totalInterest)}</td><td class="num">${r.months === null ? '-' : money(r.totalPaid)}</td></tr>`;
    })
    .join('');

  $('order').textContent = chosen.payoffOrder.length
    ? `${T.order}: ${chosen.debts.filter((d) => d.paidOffMonth).sort((a, b) => a.paidOffMonth - b.paidOffMonth).map((d) => `${d.name} (${T.paidMonth(d.paidOffMonth)})`).join(' → ')}`
    : '';

  // Remaining balance over time, as a simple bar strip (one bar per quarter).
  const sched = chosen.schedule;
  const start = sched.length ? Math.max(...sched) : 0;
  $('curve').innerHTML = sched
    .filter((_, i) => i % 3 === 0 || i === sched.length - 1)
    .map((b) => `<span style="height:${start ? Math.max(2, Math.round((b / start) * 100)) : 0}%" title="${money(b)}"></span>`)
    .join('');
}

T.defaults.forEach((d) => addRow(d));
$('add-debt').addEventListener('click', () => { addRow(); update(); });
bindForm($('debt-form'), update);
