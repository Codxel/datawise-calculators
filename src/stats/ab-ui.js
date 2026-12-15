import { significance, sampleSize } from './abtest.js';
import { $, bindForm, readForm, formatNumber, formatPct, renderRows } from '../shared/dom.js';

function updateSignificance() {
  const f = readForm($('sig-form'));
  const r = significance(f);
  const v = $('sig-verdict');
  if (!r) {
    v.className = 'verdict bad';
    v.textContent = 'Enter visitors above zero and conversions no larger than visitors.';
    ['lift', 'pvalue', 'rateA', 'rateB'].forEach((id) => { $(id).textContent = '-'; });
    $('sig-rows').innerHTML = '';
    return;
  }
  const better = r.diff >= 0 ? 'B' : 'A';
  if (r.significant) {
    v.className = 'verdict';
    v.textContent = `Significant at ${f.confidence}%: version ${better} converts better. A gap this large would appear by chance ${formatPct(r.pValue, 2)} of the time.`;
  } else {
    v.className = 'verdict warn';
    v.textContent = `Not significant at ${f.confidence}% yet. The gap could be noise; keep the test running to the planned sample size.`;
  }
  $('lift').textContent = r.lift === null ? '-' : `${r.lift >= 0 ? '+' : ''}${formatPct(r.lift)}`;
  $('pvalue').textContent = r.pValue < 0.0001 ? '< 0.0001' : formatNumber(r.pValue, 4);
  $('rateA').textContent = formatPct(r.pA, 2);
  $('rateB').textContent = formatPct(r.pB, 2);
  renderRows($('sig-rows'), [
    ['Absolute difference (B − A)', `${r.diff >= 0 ? '+' : ''}${formatNumber(r.diff * 100, 2)} points`],
    [`${f.confidence}% confidence interval`, `${formatNumber(r.ciLow * 100, 2)} to ${formatNumber(r.ciHigh * 100, 2)} points`],
    ['z-score', formatNumber(r.z, 3)],
  ]);
}

function updateSize() {
  const f = readForm($('size-form'));
  const r = sampleSize({ ...f, confidence: +f.sizeConfidence, power: +f.power });
  if (!r) {
    ['perVariant', 'total', 'days'].forEach((id) => { $(id).textContent = '-'; });
    $('size-note').textContent = 'Use a conversion rate between 0 and 100% and a lift other than zero.';
    return;
  }
  $('perVariant').textContent = formatNumber(r.perVariant);
  $('total').textContent = formatNumber(r.total);
  $('days').textContent = r.days === null ? '-' : formatNumber(r.days);
  const weeks = r.days ? Math.max(1, Math.ceil(r.days / 7)) : null;
  $('size-note').textContent = `Detects a change from ${formatPct(r.p1, 2)} to ${formatPct(r.p2, 2)}.` +
    (weeks ? ` Round up to ${weeks} full week${weeks > 1 ? 's' : ''} so every weekday is covered.` : '');
}

bindForm($('sig-form'), updateSignificance);
bindForm($('size-form'), updateSize);
