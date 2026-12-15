/**
 * Marketplace and payment fees for US sellers: pure logic, no DOM.
 * Checked 2026-12-14:
 * - PayPal: US merchant fees page (effective Nov 2026).
 * - eBay: selling fees help page, most categories, no store.
 * - Etsy: listing, transaction, processing and Offsite Ads fees.
 */

export const FEES_CHECKED = '2026-12-14';

export const PAYPAL_RATES = {
  checkout: { label: 'PayPal Checkout / invoice paid with PayPal', pct: 3.49, fixed: 0.49 },
  goods: { label: 'Send/receive money for goods and services', pct: 2.99, fixed: 0 },
  card: { label: 'Standard credit and debit card payments', pct: 2.99, fixed: 0.49 },
  venmo: { label: 'Pay with Venmo', pct: 3.49, fixed: 0.49 },
};
export const PAYPAL_INTERNATIONAL_PCT = 1.5;

const n = (v) => (Number.isFinite(+v) && +v > 0 ? +v : 0);
const round2 = (v) => Math.round(v * 100) / 100;

export function paypalFee({ amount, rate = 'checkout', international = false }) {
  const r = PAYPAL_RATES[rate] ?? PAYPAL_RATES.checkout;
  const pct = r.pct + (international ? PAYPAL_INTERNATIONAL_PCT : 0);
  const fee = round2((n(amount) * pct) / 100 + r.fixed);
  // To receive `amount` after fees, ask for (amount + fixed) / (1 - pct).
  const askFor = round2((n(amount) + r.fixed) / (1 - pct / 100));
  return { pct, fixed: r.fixed, fee, net: round2(n(amount) - fee), askFor };
}

/** eBay, most categories, sellers without a store. */
export const EBAY = { fvfPct: 13.6, fvfCap: 7500, overCapPct: 2.35, orderFeeSmall: 0.3, orderFeeLarge: 0.4, smallOrderMax: 10 };

export function ebayFee({ itemPrice, shipping = 0, salesTax = 0, itemCost = 0, shippingCost = 0, fvfPct = EBAY.fvfPct }) {
  // The final value fee applies to the total the buyer pays, including shipping and tax.
  const total = n(itemPrice) + n(shipping) + n(salesTax);
  const base = Math.min(total, EBAY.fvfCap);
  const over = Math.max(0, total - EBAY.fvfCap);
  const finalValue = (base * n(fvfPct)) / 100 + (over * EBAY.overCapPct) / 100;
  const orderFee = total <= EBAY.smallOrderMax ? EBAY.orderFeeSmall : EBAY.orderFeeLarge;
  const fees = round2(finalValue + orderFee);
  const received = n(itemPrice) + n(shipping);
  const profit = round2(received - fees - n(itemCost) - n(shippingCost));
  return { total, finalValue: round2(finalValue), orderFee, fees, profit, feePctOfSale: received ? fees / received : 0 };
}

export const ETSY = { listing: 0.2, transactionPct: 6.5, processingPct: 3, processingFixed: 0.25, offsiteAdsPct: 15, offsiteAdsPctLarge: 12, offsiteAdsCap: 100 };

export function etsyFee({ itemPrice, shipping = 0, salesTax = 0, itemCost = 0, shippingCost = 0, offsiteAd = false, largeShop = false }) {
  const order = n(itemPrice) + n(shipping);
  const transaction = (order * ETSY.transactionPct) / 100;
  // Processing applies to the full amount the buyer pays, sales tax included.
  const processing = ((order + n(salesTax)) * ETSY.processingPct) / 100 + ETSY.processingFixed;
  const offsite = offsiteAd ? Math.min((order * (largeShop ? ETSY.offsiteAdsPctLarge : ETSY.offsiteAdsPct)) / 100, ETSY.offsiteAdsCap) : 0;
  const fees = round2(ETSY.listing + transaction + processing + offsite);
  const profit = round2(order - fees - n(itemCost) - n(shippingCost));
  return {
    listing: ETSY.listing,
    transaction: round2(transaction),
    processing: round2(processing),
    offsite: round2(offsite),
    fees, profit,
    feePctOfSale: order ? fees / order : 0,
  };
}
