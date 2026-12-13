/**
 * Local LLM planner: pure estimation logic, no DOM.
 *
 * Memory model
 *   weights   = params (B) * bits per weight / 8           (GB)
 *   kv cache  = KB per token * context * kv precision factor (GB)
 *   overhead  = RUNTIME_OVERHEAD_GB
 *
 * Speed model (single user, decode phase)
 *   Decoding is memory-bandwidth bound: each token reads the active weights once.
 *   seconds/token = bytes on GPU / (GPU bandwidth * GPU_EFFICIENCY)
 *                 + bytes on CPU / (RAM bandwidth * CPU_EFFICIENCY)
 */

export const RUNTIME_OVERHEAD_GB = 0.8;
export const GPU_EFFICIENCY = 0.7;
export const CPU_EFFICIENCY = 0.6;
export const DISCRETE_RESERVED_GB = 0.8;

/** KV cache precision: factor relative to f16. */
export const KV_PRECISION = {
  f16: 1,
  q8_0: 0.53,
  q4_0: 0.28,
};

export const USE_CASES = ['general', 'coding', 'reasoning', 'vision', 'docs'];

const QUANT_PENALTY = { Q5_K_M: -1, Q4_K_M: -2, Q3_K_M: -6 };
const OFFLOAD_PENALTY = 3;

/** Memory the model can use on the GPU, and in system RAM if spilling is allowed. */
export function usableMemory({ gpu, gpuCount = 1, ramGB, os, allowSpill }) {
  let gpuGB = 0;
  if (gpu.kind === 'unified') {
    // macOS lets the GPU wire roughly 65-75% of unified memory by default.
    gpuGB = ramGB * (ramGB >= 36 ? 0.75 : 0.65);
  } else if (gpu.kind === 'discrete') {
    gpuGB = Math.max(0, gpu.vramGB * gpuCount - DISCRETE_RESERVED_GB);
  }
  const osReserveGB = os === 'Windows' ? 6 : 3;
  const ramForModelGB =
    gpu.kind === 'unified' || !allowSpill ? 0 : Math.max(0, ramGB - osReserveGB);
  return { gpuGB, ramGB: ramForModelGB };
}

/** Quality score of a model for a use case, or 0 if it does not support it. */
export function useCaseScore(model, useCase) {
  if (useCase === 'docs') {
    return model.scores.general + (model.maxContext >= 65536 ? 4 : 0);
  }
  return model.scores[useCase] ?? 0;
}

export function kvCacheGB(model, context, kvFactor) {
  return (model.kvKBPerToken * context * kvFactor) / 1048576;
}

export function totalMemoryGB(model, bitsPerWeight, kvGB) {
  const weights = model.fixedSizeGB ?? (model.paramsB * bitsPerWeight) / 8;
  return weights + kvGB + RUNTIME_OVERHEAD_GB;
}

/**
 * Pick the highest-precision quant that fits fully on the GPU; otherwise fall
 * back to Q4_K_M or Q3_K_M split between GPU and system RAM.
 * Returns null if nothing fits.
 */
export function chooseQuant(model, quants, kvGB, mem) {
  const fits = (bpw, limit) => totalMemoryGB(model, bpw, kvGB) <= limit;
  if (model.fixedSizeGB) {
    return fits(0, mem.gpuGB + mem.ramGB)
      ? { quant: 'native', totalGB: totalMemoryGB(model, 0, kvGB) }
      : null;
  }
  for (const q of quants) {
    if (fits(q.bitsPerWeight, mem.gpuGB)) {
      return { quant: q.name, totalGB: totalMemoryGB(model, q.bitsPerWeight, kvGB) };
    }
  }
  for (const name of ['Q4_K_M', 'Q3_K_M']) {
    const q = quants.find((x) => x.name === name);
    if (q && fits(q.bitsPerWeight, mem.gpuGB + mem.ramGB)) {
      return { quant: q.name, totalGB: totalMemoryGB(model, q.bitsPerWeight, kvGB) };
    }
  }
  return null;
}

/** Fraction of weights on the GPU (0..1) and the resulting run mode. */
export function placement(totalGB, kvGB, gpuGB) {
  if (totalGB <= gpuGB) return { mode: 'gpu', gpuFraction: 1 };
  if (gpuGB < 1) return { mode: 'cpu', gpuFraction: 0 };
  const weightsGB = totalGB - kvGB - RUNTIME_OVERHEAD_GB;
  const fraction = (gpuGB - kvGB - RUNTIME_OVERHEAD_GB) / weightsGB;
  return { mode: 'hybrid', gpuFraction: Math.max(0, Math.min(1, fraction)) };
}

export function tokensPerSecond({ weightsGB, model, gpuFraction, gpuBandwidth, cpuBandwidth }) {
  const activeGB = (weightsGB * model.activeB) / model.paramsB;
  let seconds = 0;
  if (gpuFraction > 0 && gpuBandwidth > 0) {
    seconds += (gpuFraction * activeGB) / (gpuBandwidth * GPU_EFFICIENCY);
  }
  if (gpuFraction < 1) {
    seconds += ((1 - gpuFraction) * activeGB) / (cpuBandwidth * CPU_EFFICIENCY);
  }
  return seconds > 0 ? 1 / seconds : 0;
}

export function isMoE(model) {
  return model.activeB < model.paramsB * 0.6;
}

/**
 * Rank every model in the catalog for the given machine.
 *
 * @param {object} input
 * @param {object} input.gpu        Entry from GPUS.
 * @param {number} input.gpuCount   Identical GPUs.
 * @param {number} input.ramGB      System RAM.
 * @param {object} input.ramKit     Entry from RAM_KITS (ignored for unified memory).
 * @param {string} input.os         'Windows' | 'Linux' | 'macOS'.
 * @param {string} input.useCase    One of USE_CASES.
 * @param {number} input.context    Requested context length in tokens.
 * @param {string} input.kvPrecision Key of KV_PRECISION.
 * @param {number} input.minSpeed   Minimum tokens/s to include a model.
 * @param {boolean} input.allowSpill Allow weights in system RAM.
 * @param {object} catalog          { models, quants }.
 * @param {number} [limit=10]
 */
export function rankModels(input, { models, quants }, limit = 10) {
  const mem = usableMemory(input);
  const kvFactor = KV_PRECISION[input.kvPrecision] ?? 1;
  const gpuBandwidth = input.gpu.bandwidthGBs;
  const cpuBandwidth =
    input.gpu.kind === 'unified' ? input.gpu.bandwidthGBs : input.ramKit.bandwidthGBs;

  const results = [];
  for (const model of models) {
    const quality = useCaseScore(model, input.useCase);
    if (!quality) continue;

    const context = Math.min(input.context, model.maxContext);
    const kvGB = kvCacheGB(model, context, kvFactor);
    const choice = chooseQuant(model, quants, kvGB, mem);
    if (!choice) continue;

    const { mode, gpuFraction } = placement(choice.totalGB, kvGB, mem.gpuGB);
    const weightsGB = choice.totalGB - kvGB - RUNTIME_OVERHEAD_GB;
    const speed = tokensPerSecond({ weightsGB, model, gpuFraction, gpuBandwidth, cpuBandwidth });
    if (speed < input.minSpeed) continue;

    const penalty = (QUANT_PENALTY[choice.quant] ?? 0) - (mode === 'gpu' ? 0 : OFFLOAD_PENALTY);
    const gpuLayers = mode === 'gpu' ? model.layers : Math.floor(model.layers * gpuFraction);
    const cpuMoeLayers =
      mode === 'gpu' ? 0 : Math.min(model.layers, Math.ceil(model.layers * (1 - gpuFraction) * 1.15));

    results.push({
      model,
      quant: choice.quant,
      totalGB: choice.totalGB,
      kvGB,
      mode,
      gpuFraction,
      speed,
      score: quality + penalty,
      context,
      gpuLayers,
      cpuMoeLayers,
      moe: isMoE(model),
    });
  }

  results.sort((a, b) => b.score - a.score || b.speed - a.speed);
  return { memory: mem, gpuBandwidth, cpuBandwidth, results: results.slice(0, limit) };
}

/** Copy-paste configuration for Ollama, llama.cpp and LM Studio. */
export function runnerConfig(result, { runner, kvPrecision, cores }) {
  const { model, quant, context, mode, gpuLayers, cpuMoeLayers, moe } = result;
  const full = mode === 'gpu';
  const cpu = mode === 'cpu';
  const ggufQuant = quant === 'native' ? 'MXFP4' : quant;

  if (runner === 'ollama') {
    const family = model.tag.split(':')[0];
    const quantNote =
      quant === 'Q4_K_M' || quant === 'native'
        ? `# The default tag is already ${quant}.`
        : `# For ${quant}: pick the matching tag at ollama.com/library/${family}/tags\n` +
          `# or run a GGUF: ollama run hf.co/<user>/<repo>-GGUF:${quant}`;
    return [
      `ollama run ${model.tag}`,
      '',
      quantNote,
      '',
      '# Modelfile',
      `FROM ${model.tag}`,
      `PARAMETER num_ctx ${context}`,
      ...(full ? [] : [`PARAMETER num_gpu ${gpuLayers}`]),
      `PARAMETER num_thread ${cores}`,
      '',
      '# Server environment',
      'OLLAMA_FLASH_ATTENTION=1',
      `OLLAMA_KV_CACHE_TYPE=${kvPrecision}`,
      `OLLAMA_CONTEXT_LENGTH=${context}`,
      'OLLAMA_HOST=127.0.0.1',
    ].join('\n');
  }

  if (runner === 'llamacpp') {
    const ngl = cpu ? '0' : full || moe ? 'all' : String(gpuLayers);
    const moeFlag = !full && !cpu && moe ? ` --n-cpu-moe ${cpuMoeLayers}` : '';
    const note = cpu
      ? 'Runs entirely on the CPU.'
      : full
        ? 'Everything fits on the GPU.'
        : moe
          ? `MoE: attention on GPU, expert weights of ${cpuMoeLayers} layers on CPU.`
          : `Partial offload: ${gpuLayers} of ${model.layers} layers on the GPU.`;
    return (
      `llama-server -hf <user>/<repo>-GGUF:${ggufQuant} -c ${context} -ngl ${ngl}${moeFlag}` +
      ` -fa on -ctk ${kvPrecision} -ctv ${kvPrecision} -t ${cores} --host 127.0.0.1 --port 8080` +
      `\n\n# ${note}`
    );
  }

  const offload = cpu
    ? '0 (CPU only)'
    : full || moe
      ? `Max (${model.layers}/${model.layers})`
      : `${gpuLayers} / ${model.layers}`;
  return [
    `Search: ${model.name} -> file ending in ${ggufQuant}.gguf`,
    `GPU Offload: ${offload}`,
    ...(!full && !cpu && moe ? ['Force model expert weights onto CPU: On'] : []),
    `Context Length: ${context}`,
    'Flash Attention: On',
    `K / V cache quantization: ${kvPrecision}`,
    `CPU Thread Pool Size: ${cores}`,
  ].join('\n');
}
