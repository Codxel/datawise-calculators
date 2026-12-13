import { priceJob, marginToMarkup } from './pricing.js';
import { formatMoney } from '../shared/dom.js';

const form = document.getElementById('pricing-form');
const $ = (id) => document.getElementById(id);

function readJob() {
  const job = {};
  form.querySelectorAll('input').forEach((input) => {
    job[input.id] = +input.value || 0;
  });
  return job;
}

function update() {
  const job = readJob();
  const q = priceJob(job);

  $('price').textContent = formatMoney(q.price);
  $('profit').textContent = formatMoney(q.profit);
  $('profitPerHour').textContent = q.profitPerHour === null ? '-' : formatMoney(q.profitPerHour);
  const markup = marginToMarkup(Math.min(job.marginPct, 90));
  $('markup').textContent = Number.isFinite(markup) ? `${markup.toFixed(0)}%` : '-';

  const rows = [
    ['Materials + hardware (with waste)', q.materials],
    ['Outside services', q.outside],
    ['Labor', q.labor],
    ['Shop overhead', q.overhead],
    ['Total cost', q.cost, true],
    ['Price (rounded up to $5)', q.price],
    ['Sales tax', q.tax],
    ['Total to customer', q.total, true],
    ['Deposit to start', q.deposit],
    ['Balance on delivery', q.balance],
  ];
  $('breakdown').innerHTML = rows
    .map(([label, value, total]) => `<tr${total ? ' class="total"' : ''}><td>${label}</td><td>${formatMoney(value)}</td></tr>`)
    .join('');
  $('deposit-alert').hidden = q.depositCoversMaterials;
}

form.addEventListener('input', update);
form.addEventListener('submit', (e) => e.preventDefault());
update();
