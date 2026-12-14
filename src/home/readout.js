// Home page readout: runs the real planner for one GPU with fixed, stated assumptions.
import { GPUS, RAM_KITS, QUANTS, MODELS } from '../llm/catalog.js';
import { rankModels } from '../llm/planner.js';
import { escapeHtml } from '../shared/dom.js';

const $ = (id) => document.getElementById(id);
const DEFAULT_GPU = 'NVIDIA RTX 5080';
const ASSUMED = {
  gpuCount: 1,
  ramGB: 32,
  ramKit: RAM_KITS.find((k) => k.name.startsWith('DDR5-6000')),
  os: 'Windows',
  context: 16384,
  kvPrecision: 'q8_0',
  minSpeed: 8,
  allowSpill: false,
  cores: 8,
};

const gpus = GPUS.filter((g) => g.kind === 'discrete');

function render() {
  const gpu = gpus[+$('ro-gpu').value];
  const useCase = $('ro-use').value;
  const out = rankModels({ ...ASSUMED, gpu, useCase }, { models: MODELS, quants: QUANTS }, 1);
  const best = out.results[0];
  const usable = out.memory.gpuGB;

  if (!best) {
    $('ro-model').textContent = 'Nothing fits fully on this card';
    $('ro-sub').textContent = 'Try the full planner: it can split a model between GPU and system RAM.';
    $('ro-mem').textContent = `0 of ${usable.toFixed(1)} GB`;
    $('ro-speed').textContent = 'n/a';
    $('ro-bar').style.width = '0%';
    return;
  }
  $('ro-model').textContent = best.model.name;
  $('ro-sub').innerHTML = `${escapeHtml(best.quant)} quantization, runs fully on the GPU`;
  $('ro-mem').textContent = `${best.totalGB.toFixed(1)} of ${usable.toFixed(1)} GB`;
  $('ro-speed').textContent = `about ${Math.round(best.speed)} tokens/s`;
  $('ro-bar').style.width = `${Math.min(100, (best.totalGB / usable) * 100).toFixed(1)}%`;
}

function init() {
  const select = $('ro-gpu');
  select.innerHTML = gpus.map((g, i) => `<option value="${i}">${escapeHtml(g.name)}</option>`).join('');
  select.value = String(Math.max(0, gpus.findIndex((g) => g.name === DEFAULT_GPU)));

  select.addEventListener('change', render);
  $('ro-use').addEventListener('change', render);
  render();
}

init();
