import { GPUS, RAM_KITS, QUANTS, MODELS } from './catalog.js';
import { rankModels, runnerConfig } from './planner.js';
import { escapeHtml, copyToClipboard } from '../shared/dom.js';

const $ = (id) => document.getElementById(id);
const MODE_LABEL = { gpu: 'Full GPU', hybrid: 'GPU + CPU', cpu: 'CPU only' };

const state = { runner: 'ollama', results: [], selected: 0, memory: null };

function fillSelect(select, items, defaultMatch) {
  select.innerHTML = items
    .map((item, i) => `<option value="${i}">${escapeHtml(item.name)}</option>`)
    .join('');
  const idx = items.findIndex(defaultMatch);
  if (idx >= 0) select.value = String(idx);
}

function readInput() {
  return {
    gpu: GPUS[+$('gpu').value],
    gpuCount: Math.max(1, +$('gpuCount').value || 1),
    ramGB: Math.max(0, +$('ramGB').value || 0),
    ramKit: RAM_KITS[+$('ramKit').value],
    os: $('os').value,
    useCase: $('useCase').value,
    context: +$('context').value,
    kvPrecision: $('kvPrecision').value,
    minSpeed: Math.max(1, +$('minSpeed').value || 1),
    allowSpill: $('allowSpill').value === 'yes',
    cores: Math.max(1, +$('cores').value || 1),
  };
}

function update() {
  const input = readInput();
  const out = rankModels(input, { models: MODELS, quants: QUANTS });
  state.results = out.results;
  state.memory = out.memory;
  state.selected = 0;

  $('stat-gpu').textContent = `${out.memory.gpuGB.toFixed(1)} GB`;
  $('stat-ram').textContent = `${out.memory.ramGB.toFixed(1)} GB`;
  $('stat-bw').textContent = `${out.gpuBandwidth || 0} / ${out.cpuBandwidth} GB/s`;
  $('stat-best').textContent = out.results[0]?.model.name ?? 'None fits';

  renderTable();
  renderConfig();
}

function renderTable() {
  const gpuGB = state.memory.gpuGB;
  $('results').innerHTML = state.results
    .map((r, i) => {
      const pct = gpuGB > 0 ? Math.min(100, (r.totalGB / gpuGB) * 100) : 100;
      const over = r.totalGB > gpuGB;
      return `<tr class="selectable" tabindex="0" data-i="${i}" aria-selected="${i === state.selected}">
        <td>${i + 1}</td>
        <td><div class="model-name">${escapeHtml(r.model.name)}</div>
            <div class="model-meta"><code>${escapeHtml(r.model.tag)}</code> · ${escapeHtml(r.model.maker)}${r.moe ? ' · MoE' : ''}</div></td>
        <td>${r.quant}</td>
        <td><span class="pill ${r.mode}">${MODE_LABEL[r.mode]}</span></td>
        <td>${r.totalGB.toFixed(1)} GB<div class="meter" aria-hidden="true"><span class="${over ? 'over' : ''}" style="width:${pct.toFixed(0)}%"></span></div></td>
        <td class="num">${Math.round(r.speed)} tok/s</td>
      </tr>`;
    })
    .join('');
  $('empty').hidden = state.results.length > 0;
}

function renderConfig() {
  const r = state.results[state.selected];
  if (!r) {
    $('settings-title').textContent = 'Runner settings';
    $('config').textContent = '# No model fits these settings yet.';
    return;
  }
  const input = readInput();
  $('settings-title').textContent = `Runner settings for ${r.model.name}`;
  $('config').textContent = runnerConfig(r, {
    runner: state.runner,
    kvPrecision: input.kvPrecision,
    cores: input.cores,
  });
}

function select(i) {
  state.selected = i;
  document.querySelectorAll('#results tr').forEach((tr) => {
    tr.setAttribute('aria-selected', String(+tr.dataset.i === i));
  });
  renderConfig();
}

function init() {
  fillSelect($('gpu'), GPUS, (g) => g.name.includes('4060 Ti 16GB'));
  fillSelect($('ramKit'), RAM_KITS, (r) => r.name.startsWith('DDR5-5600'));

  $('planner-form').addEventListener('input', update);
  $('planner-form').addEventListener('submit', (e) => e.preventDefault());

  $('results').addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-i]');
    if (tr) select(+tr.dataset.i);
  });
  $('results').addEventListener('keydown', (e) => {
    const tr = e.target.closest('tr[data-i]');
    if (tr && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      select(+tr.dataset.i);
    }
  });

  document.querySelectorAll('[data-runner]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.runner = btn.dataset.runner;
      document.querySelectorAll('[data-runner]').forEach((b) => {
        b.setAttribute('aria-selected', String(b === btn));
      });
      renderConfig();
    });
  });

  $('copy').addEventListener('click', async () => {
    const ok = await copyToClipboard($('config').textContent);
    $('copy').textContent = ok ? 'Copied' : 'Copy failed';
    setTimeout(() => ($('copy').textContent = 'Copy'), 1500);
  });

  update();
}

init();
