import { paypalFee, ebayFee, etsyFee } from './fees.js';
import { $, bindForm, readForm, formatMoney, formatPct, renderRows } from '../shared/dom.js';

const m = (v) => formatMoney(v, 'USD', 2);

function updatePaypal() {
  const f = readForm($('paypal-form'));
  const r = paypalFee({ amount: f.ppAmount, rate: f.ppRate, international: f.ppInternational });
  $('ppNet').textContent = m(r.net);
  $('ppFee').textContent = m(r.fee);
  $('ppAsk').textContent = m(r.askFor);
  $('ppNote').textContent = `Rate: ${r.pct.toFixed(2)}%${r.fixed ? ` + ${m(r.fixed)}` : ''} per payment. That is ${formatPct(+f.ppAmount ? r.fee / +f.ppAmount : 0)} of this payment.`;
}

function updateEbay() {
  const f = readForm($('ebay-form'));
  const r = ebayFee({ itemPrice: f.ebPrice, shipping: f.ebShipping, salesTax: f.ebTax, itemCost: f.ebCost, shippingCost: f.ebShipCost, fvfPct: f.ebFvf });
  $('ebProfit').textContent = m(r.profit);
  $('ebFees').textContent = m(r.fees);
  $('ebPct').textContent = formatPct(r.feePctOfSale);
  renderRows($('ebRows'), [
    ['Buyer pays (with tax)', m(r.total)],
    ['Final value fee', m(r.finalValue)],
    ['Per-order fee', m(r.orderFee)],
    ['Total eBay fees', m(r.fees), true],
    ['Item and shipping costs', m((+f.ebCost || 0) + (+f.ebShipCost || 0))],
    ['Profit', m(r.profit), true],
  ]);
}

function updateEtsy() {
  const f = readForm($('etsy-form'));
  const r = etsyFee({ itemPrice: f.etPrice, shipping: f.etShipping, salesTax: f.etTax, itemCost: f.etCost, shippingCost: f.etShipCost, offsiteAd: f.etOffsite, largeShop: f.etLarge });
  $('etProfit').textContent = m(r.profit);
  $('etFees').textContent = m(r.fees);
  $('etPct').textContent = formatPct(r.feePctOfSale);
  const rows = [
    ['Listing fee', m(r.listing)],
    ['Transaction fee (6.5%)', m(r.transaction)],
    ['Payment processing', m(r.processing)],
  ];
  if (f.etOffsite) rows.push(['Offsite Ads fee', m(r.offsite)]);
  rows.push(['Total Etsy fees', m(r.fees), true], ['Materials, labor and shipping', m((+f.etCost || 0) + (+f.etShipCost || 0))], ['Profit', m(r.profit), true]);
  renderRows($('etRows'), rows);
}

bindForm($('paypal-form'), updatePaypal);
bindForm($('ebay-form'), updateEbay);
bindForm($('etsy-form'), updateEtsy);
