import { hourlyRate, takeHome, salaryToHourly, PLATFORM_FEES } from './rate.js';
import { $, bindForm, readForm, formatAmount, formatNumber, pageLang, renderRows, escapeHtml } from '../shared/dom.js';

const lang = pageLang();
const T = {
  en: {
    platforms: { none: 'Direct clients (no platform)', upwork: 'Upwork (10% service fee)', fiverr: 'Fiverr (20% service fee)' },
    none: 'Enter hours above zero and fewer weeks off than 52.',
    verdict: (h, d) => `Charge at least ${h} an hour (${d} a day) to reach your goal.`,
    rows: ['Billable hours per year', 'Business costs', 'Taxes', 'Platform fees', 'Clients must pay per year', 'Per month'],
    salary: (s, h) => `A ${s} salary at 40 hours a week is ${h} an hour, so a freelance rate below this pays less than the job.`,
    th: ['Gross per year', 'Net per year', 'Net per month', 'Net every two weeks', 'Net per week', 'Net per hour'],
  },
  es: {
    platforms: { none: 'Clientes directos (sin plataforma)', upwork: 'Upwork (comisión de 10%)', fiverr: 'Fiverr (comisión de 20%)' },
    none: 'Escribe horas mayores a cero y menos de 52 semanas libres.',
    verdict: (h, d) => `Cobra al menos ${h} la hora (${d} por día) para llegar a tu meta.`,
    rows: ['Horas facturables al año', 'Gastos del negocio', 'Impuestos', 'Comisiones de la plataforma', 'Lo que deben pagarte al año', 'Al mes'],
    salary: (s, h) => `Un sueldo de ${s} al año con 40 horas semanales equivale a ${h} la hora; una tarifa menor paga menos que el empleo.`,
    th: ['Bruto al año', 'Neto al año', 'Neto al mes', 'Neto cada dos semanas', 'Neto por semana', 'Neto por hora'],
  },
}[lang];

const money = (v, d = 0) => formatAmount(v, lang, d);
$('platform').innerHTML = Object.keys(PLATFORM_FEES).map((k) => `<option value="${k}">${escapeHtml(T.platforms[k])}</option>`).join('');

function updateRate() {
  const f = readForm($('rate-form'));
  const r = hourlyRate({ ...f, platformPct: PLATFORM_FEES[f.platform].pct });
  const v = $('rate-verdict');
  if (!r || r.workingWeeks <= 0) {
    v.className = 'verdict warn';
    v.textContent = T.none;
    ['hourly', 'daily', 'monthly'].forEach((id) => { $(id).textContent = '-'; });
    $('rate-rows').innerHTML = '';
    return;
  }
  v.className = 'verdict';
  v.textContent = T.verdict(money(r.hourly, 2), money(r.daily));
  $('hourly').textContent = money(r.hourly, 2);
  $('daily').textContent = money(r.daily);
  $('monthly').textContent = money(r.monthlyBilled);
  renderRows($('rate-rows'), [
    [T.rows[0], formatNumber(r.billableHours)],
    [T.rows[1], money(+f.expenses || 0)],
    [T.rows[2], money(r.taxes)],
    [T.rows[3], money(r.platformFees)],
    [T.rows[4], money(r.billed), true],
    [T.rows[5], money(r.monthlyBilled)],
  ]);
  if (+f.salary > 0) $('salary-note').textContent = T.salary(money(+f.salary), money(salaryToHourly(+f.salary), 2));
  else $('salary-note').textContent = '';
}

function updateTakeHome() {
  const f = readForm($('pay-form'));
  const r = takeHome({ hourly: f.payHourly, hoursPerWeek: f.payHours, weeksPerYear: f.payWeeks, taxPct: f.payTax });
  $('netMonth').textContent = money(r.netMonth);
  $('netYear').textContent = money(r.netYear);
  renderRows($('pay-rows'), [
    [T.th[0], money(r.grossYear)], [T.th[1], money(r.netYear), true], [T.th[2], money(r.netMonth)],
    [T.th[3], money(r.netBiweekly)], [T.th[4], money(r.netWeek)], [T.th[5], money(r.netHourly, 2)],
  ]);
}

bindForm($('rate-form'), updateRate);
bindForm($('pay-form'), updateTakeHome);
