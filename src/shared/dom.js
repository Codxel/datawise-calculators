/** Small DOM helpers shared by the calculators. */

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

/** Page language from <html lang>, "en" or "es". */
export const pageLang = () => (typeof document !== 'undefined' && document.documentElement.lang === 'es' ? 'es' : 'en');
const locale = (lang) => (lang === 'es' ? 'es-419' : 'en-US');

export function formatMoney(value, currency = 'USD', decimals = 0) {
  if (!Number.isFinite(value)) return '-';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Money in the page language. English pages show US dollars; Spanish pages
 * show a plain amount, because readers use many currencies.
 */
export function formatAmount(value, lang = pageLang(), decimals = 2) {
  if (!Number.isFinite(value)) return '-';
  if (lang === 'en') return formatMoney(value, 'USD', decimals);
  return new Intl.NumberFormat(locale(lang), { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
}

export function formatNumber(value, decimals = 0, lang = pageLang()) {
  if (!Number.isFinite(value)) return '-';
  return new Intl.NumberFormat(locale(lang), { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
}

export function formatPct(fraction, decimals = 1, lang = pageLang()) {
  if (!Number.isFinite(fraction)) return '-';
  return `${formatNumber(fraction * 100, decimals, lang)}%`;
}

/** Reads every input/select/textarea of a form into {id: value}; numbers stay strings when empty. */
export function readForm(form) {
  const out = {};
  form.querySelectorAll('input, select, textarea').forEach((el) => {
    if (!el.id) return;
    if (el.type === 'checkbox') out[el.id] = el.checked;
    else if (el.type === 'number') out[el.id] = el.value === '' ? '' : +el.value;
    else out[el.id] = el.value;
  });
  return out;
}

/** Calls `update` now and on every change of the form. */
export function bindForm(form, update) {
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', (e) => e.preventDefault());
  update();
}

export const $ = (id) => document.getElementById(id);

/** Renders rows of [label, value, isTotal] into a <tbody>. */
export function renderRows(tbody, rows) {
  tbody.innerHTML = rows
    .map(([label, value, total]) => `<tr${total ? ' class="total"' : ''}><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`)
    .join('');
}

export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
