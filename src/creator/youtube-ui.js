import { NICHES, SHORTS_RPM, youtubeEarnings } from './cpm.js';
import { $, bindForm, readForm, formatMoney, formatNumber, renderRows, escapeHtml } from '../shared/dom.js';

const niche = $('niche');
niche.innerHTML = Object.entries(NICHES).map(([k, n]) => `<option value="${k}">${escapeHtml(n.label)} ($${n.low} to $${n.high})</option>`).join('');
niche.value = 'tech';
const fillRpm = () => { const n = NICHES[niche.value]; $('rpmLow').value = n.low; $('rpmHigh').value = n.high; };
niche.addEventListener('change', fillRpm);
fillRpm();

const range = (a, b) => `${formatMoney(a, 'USD', 0)} to ${formatMoney(b, 'USD', 0)}`;

function update() {
  const f = readForm($('yt-form'));
  const long = youtubeEarnings({ monthlyViews: f.monthlyViews, rpmLow: f.rpmLow, rpmHigh: f.rpmHigh });
  const shorts = youtubeEarnings({ monthlyViews: 0, rpmLow: 0, rpmHigh: 0, shortsViews: f.shortsViews });
  const all = youtubeEarnings(f);
  $('monthly').textContent = range(all.monthlyLow, all.monthlyHigh);
  $('yearly').textContent = range(all.yearlyLow, all.yearlyHigh);
  renderRows($('yt-rows'), [
    [`Long-form: ${formatNumber(+f.monthlyViews || 0)} views at $${f.rpmLow || 0} to $${f.rpmHigh || 0} RPM`, range(long.monthlyLow, long.monthlyHigh)],
    [`Shorts: ${formatNumber(+f.shortsViews || 0)} views at $${SHORTS_RPM.low} to $${SHORTS_RPM.high} RPM`, range(shorts.monthlyLow, shorts.monthlyHigh)],
    ['Total per month', range(all.monthlyLow, all.monthlyHigh), true],
  ]);
}

bindForm($('yt-form'), update);
