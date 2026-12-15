import { API_MODELS, estimateTokens, rankApiCosts, monthlyTokens, localCost, breakEvenMonths } from './costs.js';
import { $, bindForm, readForm, formatMoney, formatNumber, escapeHtml } from '../shared/dom.js';

const form = $('cost-form');
const select = $('compareModel');
select.innerHTML = API_MODELS.map((m) => `<option value="${m.id}">${escapeHtml(m.name)}</option>`).join('');
select.value = 'claude-sonnet-5-5';

const money = (v) => formatMoney(v, 'USD', v < 10 ? 2 : 0);
const compact = (v) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(v);

function update() {
  const f = readForm(form);
  const sample = estimateTokens(f.sample);
  $('token-count').textContent = sample.tokens
    ? `About ${formatNumber(sample.tokens)} tokens (${formatNumber(sample.low)} to ${formatNumber(sample.high)}), ${formatNumber(sample.words)} words, ${formatNumber(sample.chars)} characters`
    : 'About 0 tokens';

  const workload = { requestsPerDay: f.requestsPerDay, inputTokens: f.inputTokens, outputTokens: f.outputTokens, daysPerMonth: f.daysPerMonth };
  const ranked = rankApiCosts(workload);
  const volume = monthlyTokens(workload);
  $('volume').textContent = compact(volume.input + volume.output);
  $('cheapest').textContent = money(ranked[0].monthly);

  const local = localCost({ ...f, daysPerMonth: f.daysPerMonth });
  $('local').textContent = money(local.monthly);
  const target = ranked.find((r) => r.model.id === f.compareModel) ?? ranked[0];
  const months = breakEvenMonths(target.monthly, local, f.hardwareCost);
  $('payback').textContent = months === null ? 'Never' : months < 1 ? '< 1 month' : `${formatNumber(months, months < 10 ? 1 : 0)} months`;

  const v = $('verdict');
  if (months === null) {
    v.className = 'verdict warn';
    v.textContent = `${target.model.name} costs ${money(target.monthly)} a month, no more than the electricity to run it locally. The API is the cheaper choice.`;
  } else if (months <= +f.lifeMonths) {
    v.className = 'verdict';
    v.textContent = `Against ${target.model.name} (${money(target.monthly)} a month), the hardware pays for itself in about ${formatNumber(months, 1)} months, within its ${f.lifeMonths}-month life, if a local model is good enough for the job.`;
  } else {
    v.className = 'verdict warn';
    v.textContent = `Against ${target.model.name} (${money(target.monthly)} a month), the hardware would take ${formatNumber(months)} months to pay back, longer than its useful life. Stay on the API unless privacy matters more.`;
  }

  $('models').innerHTML = ranked
    .map((r, i) => `<tr${r.model.id === target.model.id ? ' class="best"' : ''}><td><span class="model-name">${escapeHtml(r.model.name)}</span><div class="model-meta">${escapeHtml(r.model.provider)}${i === 0 ? ' · cheapest' : ''}</div></td><td class="num">$${r.model.input}</td><td class="num">$${r.model.output}</td><td class="num">${money(r.monthly)}</td><td class="num">${formatMoney(r.perRequest, 'USD', r.perRequest < 0.01 ? 4 : 3)}</td></tr>`)
    .join('');
}

$('use-input').addEventListener('click', () => { $('inputTokens').value = estimateTokens($('sample').value).tokens; update(); });
$('use-output').addEventListener('click', () => { $('outputTokens').value = estimateTokens($('sample').value).tokens; update(); });
bindForm(form, update);
