import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GPUS, RAM_KITS, QUANTS, MODELS } from '../src/llm/catalog.js';
import {
  usableMemory, kvCacheGB, totalMemoryGB, chooseQuant, placement,
  tokensPerSecond, rankModels, runnerConfig, useCaseScore, KV_PRECISION,
} from '../src/llm/planner.js';

const gpu = (name) => GPUS.find((g) => g.name === name);
const ram = (prefix) => RAM_KITS.find((r) => r.name.startsWith(prefix));
const catalog = { models: MODELS, quants: QUANTS };

const baseInput = {
  gpu: gpu('NVIDIA RTX 4090'), gpuCount: 1, ramGB: 64, ramKit: ram('DDR5-5600'),
  os: 'Linux', useCase: 'general', context: 16384, kvPrecision: 'q8_0',
  minSpeed: 8, allowSpill: true,
};

test('catalog entries are well formed', () => {
  assert.ok(GPUS.length > 50);
  assert.ok(MODELS.length > 30);
  const kinds = new Set(['cpu', 'discrete', 'unified']);
  for (const g of GPUS) assert.ok(kinds.has(g.kind), g.name);
  for (const m of MODELS) {
    assert.ok(m.activeB <= m.paramsB, m.name);
    assert.ok(m.layers > 0 && m.maxContext >= 2048, m.name);
    assert.match(m.tag, /^[\w.-]+:[\w.-]+$/, m.name);
  }
  const bpw = QUANTS.map((q) => q.bitsPerWeight);
  assert.deepEqual(bpw, [...bpw].sort((a, b) => b - a), 'quants ordered high to low precision');
});

test('usable memory: discrete GPU reserves 0.8 GB per card total', () => {
  const m = usableMemory({ gpu: gpu('NVIDIA RTX 4090'), gpuCount: 2, ramGB: 64, os: 'Windows', allowSpill: true });
  assert.equal(m.gpuGB, 47.2);
  assert.equal(m.ramGB, 58);
});

test('usable memory: unified memory never spills and uses 65/75% of RAM', () => {
  const mac = GPUS.find((g) => g.kind === 'unified');
  assert.equal(usableMemory({ gpu: mac, ramGB: 16, os: 'macOS', allowSpill: true }).gpuGB, 16 * 0.65);
  const big = usableMemory({ gpu: mac, ramGB: 64, os: 'macOS', allowSpill: true });
  assert.equal(big.gpuGB, 48);
  assert.equal(big.ramGB, 0);
});

test('usable memory: spill disabled means no RAM for weights', () => {
  assert.equal(usableMemory({ ...baseInput, allowSpill: false }).ramGB, 0);
});

test('KV cache scales linearly with context and precision', () => {
  const m = MODELS[0];
  const a = kvCacheGB(m, 8192, 1);
  assert.ok(Math.abs(kvCacheGB(m, 16384, 1) - 2 * a) < 1e-12);
  assert.ok(kvCacheGB(m, 8192, KV_PRECISION.q4_0) < kvCacheGB(m, 8192, KV_PRECISION.q8_0));
});

test('total memory: 8B model at Q4_K_M is about 4.85 GB of weights', () => {
  const m = { paramsB: 8, fixedSizeGB: null };
  assert.ok(Math.abs(totalMemoryGB(m, 4.85, 0) - (4.85 + 0.8)) < 1e-9);
});

test('chooseQuant prefers the highest precision that fits on the GPU', () => {
  const m = { paramsB: 8, fixedSizeGB: null };
  const r = chooseQuant(m, QUANTS, 1, { gpuGB: 24, ramGB: 0 });
  assert.equal(r.quant, 'Q8_0');
  const tight = chooseQuant(m, QUANTS, 1, { gpuGB: 7.6, ramGB: 0 });
  assert.equal(tight.quant, 'Q5_K_M');
});

test('chooseQuant falls back to a GPU+RAM split, or null', () => {
  const m = { paramsB: 70, fixedSizeGB: null };
  assert.equal(chooseQuant(m, QUANTS, 2, { gpuGB: 16, ramGB: 48 }).quant, 'Q4_K_M');
  assert.equal(chooseQuant(m, QUANTS, 2, { gpuGB: 4, ramGB: 4 }), null);
});

test('placement classifies GPU, hybrid and CPU runs', () => {
  assert.deepEqual(placement(10, 1, 12), { mode: 'gpu', gpuFraction: 1 });
  assert.equal(placement(10, 1, 0).mode, 'cpu');
  const h = placement(20.8, 2, 10);
  assert.equal(h.mode, 'hybrid');
  assert.ok(Math.abs(h.gpuFraction - 7.2 / 18) < 1e-9);
});

test('speed is bandwidth bound and MoE reads only active weights', () => {
  const dense = { paramsB: 10, activeB: 10 };
  const moe = { paramsB: 10, activeB: 1 };
  const args = { weightsGB: 6, gpuFraction: 1, gpuBandwidth: 1000, cpuBandwidth: 90 };
  const d = tokensPerSecond({ ...args, model: dense });
  assert.ok(Math.abs(d - 1000 * 0.7 / 6) < 1e-9);
  assert.ok(Math.abs(tokensPerSecond({ ...args, model: moe }) - 10 * d) < 1e-6);
});

test('docs use case boosts long-context models', () => {
  const m = { scores: { general: 50 }, maxContext: 131072 };
  assert.equal(useCaseScore(m, 'docs'), 54);
  assert.equal(useCaseScore({ ...m, maxContext: 8192 }, 'docs'), 50);
});

test('rankModels returns sorted, filtered results for an RTX 4090', () => {
  const { results } = rankModels(baseInput, catalog);
  assert.ok(results.length > 0 && results.length <= 10);
  for (let i = 1; i < results.length; i++) {
    assert.ok(results[i - 1].score >= results[i].score);
  }
  for (const r of results) {
    assert.ok(r.speed >= baseInput.minSpeed);
    assert.ok(r.context <= r.model.maxContext);
  }
});

test('rankModels on CPU only never reports GPU modes', () => {
  const { results } = rankModels({ ...baseInput, gpu: gpu('None (CPU only)'), minSpeed: 1 }, catalog);
  assert.ok(results.length > 0);
  for (const r of results) assert.equal(r.mode, 'cpu');
});

test('rankModels: vision use case only lists vision models', () => {
  const { results } = rankModels({ ...baseInput, useCase: 'vision' }, catalog);
  for (const r of results) assert.ok(r.model.scores.vision > 0, r.model.name);
});

test('runner configs contain the key settings', () => {
  const [best] = rankModels(baseInput, catalog).results;
  const opts = { kvPrecision: 'q8_0', cores: 16 };
  const ollama = runnerConfig(best, { ...opts, runner: 'ollama' });
  assert.match(ollama, new RegExp(`ollama run ${best.model.tag}`));
  assert.match(ollama, /OLLAMA_KV_CACHE_TYPE=q8_0/);
  const llama = runnerConfig(best, { ...opts, runner: 'llamacpp' });
  assert.match(llama, /llama-server .* -c \d+ -ngl \S+/);
  assert.match(llama, /-t 16/);
  const lms = runnerConfig(best, { ...opts, runner: 'lmstudio' });
  assert.match(lms, /GPU Offload:/);
});

test('CPU-only llama.cpp config uses -ngl 0', () => {
  const [r] = rankModels({ ...baseInput, gpu: gpu('None (CPU only)'), minSpeed: 1 }, catalog).results;
  const cfg = runnerConfig(r, { runner: 'llamacpp', kvPrecision: 'q8_0', cores: 8 });
  assert.match(cfg, /-ngl 0 /);
  assert.match(cfg, /Runs entirely on the CPU/);
});
