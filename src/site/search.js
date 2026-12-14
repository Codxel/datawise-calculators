// Universal search box: filters the calculator catalog, and answers any sum typed into it.
import { evaluate, formatResult } from './expr.js';
import { CATEGORIES } from './registry.js';

const lang = document.documentElement.lang === 'es' ? 'es' : 'en';
const T = {
  en: { all: 'All', count: (n) => `${n} calculator${n === 1 ? '' : 's'}`, none: 'No calculator matches', enter: 'Press Enter to open' },
  es: { all: 'Todas', count: (n) => `${n} calculadora${n === 1 ? '' : 's'}`, none: 'Ninguna calculadora coincide', enter: 'Pulsa Enter para abrir' },
}[lang];

const $ = (id) => document.getElementById(id);
const input = $('q');
const items = [...document.querySelectorAll('.catalog-item')];
const groups = [...document.querySelectorAll('.catalog-group')];
const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
let category = 'all';

function renderChips() {
  const present = new Set(groups.map((g) => g.dataset.category));
  const chips = [['all', T.all], ...Object.entries(CATEGORIES).filter(([k]) => present.has(k)).map(([k, v]) => [k, v[lang]])];
  $('chips').innerHTML = chips
    .map(([k, label]) => `<button type="button" class="chip" data-filter="${k}" aria-pressed="${k === category}">${label}</button>`)
    .join('');
}

function update() {
  const q = input.value.trim();
  const value = evaluate(q);
  const isMath = value !== null;
  $('calc-result').hidden = !isMath;
  if (isMath) $('calc-value').textContent = formatResult(value, lang === 'es' ? 'es-419' : 'en-US');

  // While a sum is typed, keep the whole catalog in view.
  const terms = isMath ? [] : fold(q).split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const item of items) {
    const group = item.closest('.catalog-group').dataset.category;
    const text = fold(item.dataset.search);
    const match = (category === 'all' || group === category) && terms.every((t) => text.includes(t));
    item.hidden = !match;
    if (match) shown++;
  }
  for (const g of groups) g.hidden = !g.querySelector('.catalog-item:not([hidden])');
  $('empty-note').hidden = shown > 0;
  $('finder-status').textContent = shown === 0 ? T.none : terms.length ? `${T.count(shown)} · ${T.enter}` : T.count(shown);
}

renderChips();
input.addEventListener('input', update);
$('chips').addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  category = btn.dataset.filter;
  renderChips();
  update();
});
$('finder-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (evaluate(input.value.trim()) !== null) return;
  const first = items.find((i) => !i.hidden);
  if (first && input.value.trim()) window.location.href = first.querySelector('a').href;
});
document.querySelectorAll('.example').forEach((b) =>
  b.addEventListener('click', () => {
    input.value = b.dataset.q;
    input.focus();
    update();
  }),
);

// Deep link: ?q=... fills the box (lets people share a search or a sum).
const fromUrl = new URLSearchParams(window.location.search).get('q');
if (fromUrl) input.value = fromUrl;
update();
