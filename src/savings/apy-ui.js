import { interest, UNIT_YEARS } from './apy.js';
import { $, bindForm, readForm, formatNumber, pageLang, renderRows, escapeHtml } from '../shared/dom.js';

const lang = pageLang();
const loc = lang === 'es' ? 'es-419' : 'en-US';

const T = {
  en: {
    units: { second: 'second', minute: 'minute', hour: 'hour', day: 'day', week: 'week', month: 'month', quarter: 'quarter', year: 'year' },
    plural: { second: 'seconds', minute: 'minutes', hour: 'hours', day: 'days', week: 'weeks', month: 'months', quarter: 'quarters', year: 'years' },
    per: (u) => `Per ${u}`,
    need: 'Enter an amount, a rate and a length of time.',
    verdict: (amt, time, earned, mode) => `${amt} earns ${earned} in ${time}${mode}.`,
    modeR: ' with the interest left in to compound',
    modeW: ' if you take the interest out as it arrives',
    rows: {
      apy: 'APY (effective yearly yield)',
      cont: 'Same as an APR, compounded continuously',
      daily: 'Same as an APR, compounded daily',
      monthly: 'Same as an APR, compounded monthly',
      naive: (x) => `Shortcut "APY × time" would say`,
      double: 'Money doubles in',
      target: (x) => `Time to earn ${x}`,
      never: 'never at this rate',
    },
  },
  es: {
    units: { second: 'segundo', minute: 'minuto', hour: 'hora', day: 'día', week: 'semana', month: 'mes', quarter: 'trimestre', year: 'año' },
    plural: { second: 'segundos', minute: 'minutos', hour: 'horas', day: 'días', week: 'semanas', month: 'meses', quarter: 'trimestres', year: 'años' },
    per: (u) => `Por ${u}`,
    need: 'Escribe un monto, una tasa y un plazo.',
    verdict: (amt, time, earned, mode) => `${amt} gana ${earned} en ${time}${mode}.`,
    modeR: ' si dejas los intereses para que se capitalicen',
    modeW: ' si retiras los intereses a medida que llegan',
    rows: {
      apy: 'APY (rendimiento anual efectivo)',
      cont: 'Igual a una TNA con capitalización continua',
      daily: 'Igual a una TNA con capitalización diaria',
      monthly: 'Igual a una TNA con capitalización mensual',
      naive: () => 'El atajo "APY × tiempo" diría',
      double: 'El dinero se duplica en',
      target: (x) => `Tiempo para ganar ${x}`,
      never: 'nunca con esta tasa',
    },
  },
}[lang];

/** Money with enough digits to show tiny amounts like interest per second. */
function money(v) {
  if (!Number.isFinite(v)) return '-';
  const abs = Math.abs(v);
  const opts = abs >= 1 || abs === 0
    ? { minimumFractionDigits: 2, maximumFractionDigits: 2 }
    : abs >= 0.01
      ? { minimumFractionDigits: 2, maximumFractionDigits: 4 }
      : { maximumSignificantDigits: 3 };
  if (lang === 'en') return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', ...opts }).format(v);
  return new Intl.NumberFormat(loc, opts).format(v);
}

const pct = (f, d = 3) => `${formatNumber(f * 100, d)}%`;

function timeLabel(amount, unit) {
  const n = +amount;
  return `${formatNumber(n, n % 1 ? 2 : 0)} ${n === 1 ? T.units[unit] : T.plural[unit]}`;
}

/** Years as the most readable unit. */
function duration(years) {
  if (!Number.isFinite(years)) return T.rows.never;
  const order = ['year', 'month', 'week', 'day', 'hour', 'minute', 'second'];
  for (const u of order) {
    const n = years / UNIT_YEARS[u];
    if (n >= 1 || u === 'second') {
      const d = n >= 100 ? 0 : 1;
      const shown = +n.toFixed(d);
      return `${formatNumber(shown, shown % 1 ? d : 0)} ${shown === 1 ? T.units[u] : T.plural[u]}`;
    }
  }
  return '-';
}

const form = $('apy-form');
const compWrap = $('compounding-field');
const syncType = () => { compWrap.hidden = $('rateType').value !== 'apr'; };
$('rateType').addEventListener('change', syncType);
syncType();

function update() {
  const f = readForm(form);
  const reinvest = f.reinvest === 'yes';
  const r = f.principal === '' || f.ratePct === '' || f.amount === '' ? null
    : interest({ principal: f.principal, ratePct: f.ratePct, rateType: f.rateType, compounding: f.compounding, amount: f.amount, unit: f.unit, reinvest, target: f.target });
  const v = $('apy-verdict');
  if (!r) {
    v.className = 'verdict warn';
    v.textContent = T.need;
    ['earned', 'balance', 'perDay', 'perMonth'].forEach((id) => { $(id).textContent = '-'; });
    $('period-rows').innerHTML = '';
    $('apy-rows').innerHTML = '';
    return;
  }
  v.className = r.earned < 0 ? 'verdict bad' : 'verdict';
  v.textContent = T.verdict(money(+f.principal), timeLabel(f.amount, f.unit), money(r.earned), reinvest ? T.modeR : T.modeW);
  const per = (u) => r.periods.find((p) => p.unit === u)[reinvest ? 'reinvested' : 'withdrawn'];
  $('earned').textContent = money(r.earned);
  $('balance').textContent = money(r.balance);
  $('perDay').textContent = money(per('day'));
  $('perMonth').textContent = money(per('month'));

  $('period-rows').innerHTML = r.periods
    .map((p) => `<tr><td>${escapeHtml(T.per(T.units[p.unit]))}</td><td class="num">${escapeHtml(money(p.reinvested))}</td><td class="num">${escapeHtml(money(p.withdrawn))}</td></tr>`)
    .join('');

  const rows = [
    [T.rows.apy, pct(r.apy)],
    [T.rows.cont, pct(r.aprContinuous)],
    [T.rows.daily, pct(r.aprDaily)],
    [T.rows.monthly, pct(r.aprMonthly)],
    [T.rows.naive(), money(r.naive)],
  ];
  if (r.doublingYears) rows.push([T.rows.double, duration(r.doublingYears)]);
  if (+f.target > 0) rows.push([T.rows.target(money(+f.target)), r.timeToTarget ? duration(r.timeToTarget) : T.rows.never, true]);
  renderRows($('apy-rows'), rows);
}

bindForm(form, update);
