import { parseNumbers, describe, zScore } from './describe.js';
import { $, bindForm, readForm, formatNumber, formatPct, renderRows } from '../shared/dom.js';

const fmt = (v) => (v === null || !Number.isFinite(v) ? '-' : formatNumber(v, Math.abs(v) >= 1000 ? 2 : 4).replace(/\.?0+$/, ''));

function update() {
  const f = readForm($('sd-form'));
  const xs = parseNumbers(f.data);
  const d = describe(xs);
  $('parsed').textContent = xs.length ? `${xs.length} numbers read` : 'No numbers found yet';
  if (!d) {
    ['sampleSd', 'popSd', 'mean', 'count'].forEach((id) => { $(id).textContent = '-'; });
    $('sd-rows').innerHTML = '';
    return;
  }
  $('sampleSd').textContent = fmt(d.sampleSd);
  $('popSd').textContent = fmt(d.popSd);
  $('mean').textContent = fmt(d.mean);
  $('count').textContent = formatNumber(d.count);
  const rows = [
    ['Sample variance (s²)', fmt(d.sampleVariance)],
    ['Population variance (σ²)', fmt(d.popVariance)],
    ['Median', fmt(d.median)],
    ['Minimum / maximum', `${fmt(d.min)} / ${fmt(d.max)}`],
    ['Range', fmt(d.range)],
    ['Sum', fmt(d.sum)],
    ['Standard error of the mean', fmt(d.standardError)],
    ['Coefficient of variation', d.cv === null ? '-' : formatPct(d.cv)],
  ];
  if (f.value !== '' && d.sampleSd) rows.push([`z-score of ${fmt(+f.value)}`, fmt(zScore(+f.value, d.mean, d.sampleSd))]);
  renderRows($('sd-rows'), rows);
}

bindForm($('sd-form'), update);
