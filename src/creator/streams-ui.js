import { TIKTOK, TWITCH, KICK, tiktokEarnings, twitchEarnings, kickEarnings, subComparison } from './streams.js';
import { $, bindForm, readForm, formatMoney, formatNumber, renderRows, escapeHtml } from '../shared/dom.js';

const usd = (v, d = 0) => formatMoney(v, 'USD', d);
const range = (a, b) => (Math.round(a) === Math.round(b) ? usd(a) : `${usd(a)} to ${usd(b)}`);
const setDefaults = (map) => { for (const [id, v] of Object.entries(map)) if ($(id) && $(id).value === '') $(id).value = v; };

if ($('tiktok-form')) {
  setDefaults({ rpmLow: TIKTOK.rpmLow, rpmHigh: TIKTOK.rpmHigh });
  bindForm($('tiktok-form'), () => {
    const f = readForm($('tiktok-form'));
    const r = tiktokEarnings(f);
    $('monthly').textContent = range(r.monthlyLow, r.monthlyHigh);
    $('yearly').textContent = range(r.yearlyLow, r.yearlyHigh);
    renderRows($('tt-rows'), [
      [`Qualified views (${formatNumber(+f.qualifiedPct || 0)}% of ${formatNumber(+f.views || 0)})`, formatNumber(r.qualified)],
      [`Creator Rewards at $${f.rpmLow || 0} to $${f.rpmHigh || 0} per 1,000`, range(r.rewardsLow, r.rewardsHigh)],
      [`LIVE gifts: ${formatNumber(+f.diamonds || 0)} diamonds at $${TIKTOK.diamondValue}`, usd(r.live)],
      [`Brand deals: ${formatNumber(+f.sponsoredPosts || 0)} × ${usd(+f.postPrice || 0)}`, usd(r.deals)],
      ['Total per month', range(r.monthlyLow, r.monthlyHigh), true],
    ]);
  });
}

if ($('twitch-form')) {
  setDefaults({ adRate: TWITCH.adRate });
  bindForm($('twitch-form'), () => {
    const f = readForm($('twitch-form'));
    const r = twitchEarnings(f);
    const split = `${f.splitPct}%`;
    $('monthly').textContent = usd(r.monthly);
    $('yearly').textContent = usd(r.yearly);
    $('subsOut').textContent = usd(r.subsTotal);
    renderRows($('tw-rows'), [
      [`Tier 1 subs: ${formatNumber(+f.tier1 || 0)} × $${TWITCH.tierPrice[1]} × ${split}`, usd(r.subs.tier1)],
      [`Tier 2 subs: ${formatNumber(+f.tier2 || 0)} × $${TWITCH.tierPrice[2]} × ${split}`, usd(r.subs.tier2)],
      [`Tier 3 subs: ${formatNumber(+f.tier3 || 0)} × $${TWITCH.tierPrice[3]} × ${split}`, usd(r.subs.tier3)],
      [`Prime subs: ${formatNumber(+f.prime || 0)}, paid like Tier 1`, usd(r.subs.prime)],
      [`Bits: ${formatNumber(+f.bits || 0)} × $0.01`, usd(r.bits)],
      [`Ads: ${formatNumber(r.impressions)} impressions at $${f.adRate || 0} per 1,000`, usd(r.ads)],
      ['Total per month', usd(r.monthly), true],
    ]);
  });
}

if ($('kick-form')) {
  setDefaults({ subPrice: KICK.subPrice, subShare: KICK.subShare, tipFeePct: KICK.tipFeePct, partnerHourly: KICK.partnerHourly });
  bindForm($('kick-form'), () => {
    const f = readForm($('kick-form'));
    const r = kickEarnings(f);
    $('monthly').textContent = usd(r.monthly);
    $('yearly').textContent = usd(r.yearly);
    $('subsOut').textContent = usd(r.subs);
    renderRows($('kick-rows'), [
      [`Subs: ${formatNumber(+f.subs || 0)} × ${usd(+f.subPrice || 0, 2)} × ${f.subShare || 0}%`, usd(r.subs)],
      [`Tips: ${usd(+f.tips || 0)} minus ${f.tipFeePct || 0}% processing`, usd(r.tips)],
      [f.partner ? `Partner Program: ${formatNumber(+f.hours || 0)} hours × ${usd(+f.partnerHourly || 0)}` : 'Partner Program: not in it', usd(r.partner)],
      ['Total per month', usd(r.monthly), true],
    ]);
    $('compare-rows').innerHTML = subComparison(f.subs)
      .map((c) => `<tr><td>${escapeHtml(c.platform)}</td><td class="num">${escapeHtml(usd(c.perSub, 2))}</td><td class="num">${escapeHtml(usd(c.total))}</td></tr>`)
      .join('');
  });
}
