import { solveCpm } from './cpm.js';
import { $, bindForm, readForm, formatMoney, formatNumber, formatPct, renderRows } from '../shared/dom.js';

function update() {
  const f = readForm($('cpm-form'));
  const input = { cost: f.cost, impressions: f.impressions, cpm: f.cpm, clicks: f.clicks };
  // Solve for the empty field; with all three filled, recompute CPM.
  let solving = 'cpm';
  if (f.impressions === '' && f.cost !== '' && f.cpm !== '') solving = 'impressions';
  else if (f.cost === '' && f.impressions !== '' && f.cpm !== '') solving = 'cost';
  if (solving === 'cpm') input.cpm = '';
  if (solving === 'impressions') input.impressions = '';
  if (solving === 'cost') input.cost = '';
  const r = solveCpm(input);
  const v = $('cpm-verdict');
  if (!r) {
    v.className = 'verdict warn';
    v.textContent = 'Fill in two of spend, impressions and CPM.';
    ['solved', 'cpc', 'ctr'].forEach((id) => { $(id).textContent = '-'; });
    $('cpm-rows').innerHTML = '';
    return;
  }
  const labels = { cpm: 'CPM', impressions: 'Impressions', cost: 'Ad spend' };
  $('solvedLabel').textContent = labels[solving];
  $('solved').textContent = solving === 'impressions' ? formatNumber(r.impressions) : formatMoney(solving === 'cpm' ? r.cpm : r.cost, 'USD', 2);
  $('cpc').textContent = r.cpc === null ? '-' : formatMoney(r.cpc, 'USD', 2);
  $('ctr').textContent = r.ctr === null ? '-' : formatPct(r.ctr, 2);
  v.className = 'verdict';
  v.textContent = `${formatMoney(r.cost, 'USD', 2)} buys ${formatNumber(r.impressions)} impressions at a ${formatMoney(r.cpm, 'USD', 2)} CPM.`;
  renderRows($('cpm-rows'), [
    ['Ad spend', formatMoney(r.cost, 'USD', 2)],
    ['Impressions', formatNumber(r.impressions)],
    ['CPM', formatMoney(r.cpm, 'USD', 2)],
    ['Cost per click', r.cpc === null ? '-' : formatMoney(r.cpc, 'USD', 2)],
    ['Click-through rate', r.ctr === null ? '-' : formatPct(r.ctr, 2)],
  ]);
}

bindForm($('cpm-form'), update);
