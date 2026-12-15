/**
 * CPU/GPU balance estimate: pure logic, no DOM.
 *
 * Each part gets a frame-rate "capacity": the CPU's is its index (lower for
 * CPU-heavy games), the GPU's is its index scaled by resolution. The game runs
 * at the lower of the two; the bottleneck is how much the faster part waits.
 */
import { RESOLUTIONS, WORKLOADS } from './hardware.js';

export const BALANCED_BELOW = 0.1;

export function balance(cpu, gpu, resolution = '1440p', workload = 'aaa') {
  const res = RESOLUTIONS[resolution] ?? RESOLUTIONS['1440p'];
  const wl = WORKLOADS[workload] ?? WORKLOADS.aaa;
  const cpuCap = cpu.perf * wl.cpuScale;
  const gpuCap = gpu.perf * res.gpuScale;
  const limiter = cpuCap < gpuCap ? 'cpu' : 'gpu';
  const bottleneck = 1 - Math.min(cpuCap, gpuCap) / Math.max(cpuCap, gpuCap);
  return {
    cpuCap, gpuCap, limiter, bottleneck,
    balanced: bottleneck < BALANCED_BELOW,
    // Share of the faster part's capacity that goes unused.
    unusedShare: bottleneck,
  };
}

/** Same pair at every resolution, so users see where the limit moves. */
export function balanceByResolution(cpu, gpu, workload = 'aaa') {
  return Object.keys(RESOLUTIONS).map((key) => ({ resolution: key, ...balance(cpu, gpu, key, workload) }));
}

/** Cheapest step that removes the limit: the slowest part in `list` that would match. */
export function matchingPart(list, targetCap, scale) {
  const sorted = [...list].sort((a, b) => a.perf - b.perf);
  return sorted.find((p) => p.perf * scale >= targetCap * (1 - BALANCED_BELOW)) ?? sorted[sorted.length - 1];
}
