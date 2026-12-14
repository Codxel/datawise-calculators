/**
 * Power supply sizing and running cost: pure logic, no DOM.
 *
 * Load = CPU peak + GPU board power + the rest of the system. The recommended
 * size keeps the peak load at or below about 70% of the label, which leaves
 * room for GPU power spikes and keeps the PSU in its efficient range.
 */

export const PSU_SIZES = [450, 550, 650, 750, 850, 1000, 1200, 1300, 1600];
export const TARGET_LOAD = 0.7;

export const EFFICIENCY = {
  bronze: { label: '80 Plus Bronze', eff: 0.85 },
  gold: { label: '80 Plus Gold', eff: 0.9 },
  platinum: { label: '80 Plus Platinum', eff: 0.92 },
  titanium: { label: '80 Plus Titanium', eff: 0.94 },
};

const n = (v) => (Number.isFinite(+v) && +v > 0 ? +v : 0);

export function systemLoad({ cpuWatts, gpuWatts, gpuCount = 1, ramSticks = 2, drives = 2, fans = 4, extrasWatts = 15 }) {
  const parts = {
    cpu: n(cpuWatts),
    gpu: n(gpuWatts) * Math.max(1, n(gpuCount)),
    motherboard: 50,
    ram: 5 * n(ramSticks),
    drives: 8 * n(drives),
    fans: 3 * n(fans),
    extras: n(extrasWatts),
  };
  const peak = Object.values(parts).reduce((s, w) => s + w, 0);
  return { parts, peak };
}

export function recommendPsu(peakWatts) {
  const needed = peakWatts / TARGET_LOAD;
  const size = PSU_SIZES.find((s) => s >= needed) ?? Math.ceil(needed / 100) * 100;
  const minimum = PSU_SIZES.find((s) => s >= peakWatts * 1.1) ?? Math.ceil((peakWatts * 1.1) / 100) * 100;
  return { needed, size, minimum, loadAtSize: peakWatts / size };
}

/**
 * Electricity cost. Gaming draws about 85% of GPU board power and 60% of CPU
 * peak; idle draws about 60 W at the wall for a desktop.
 */
export function runningCost({ parts, efficiency = 0.9, gamingHours, idleHours = 0, pricePerKWh, days = 30 }) {
  const gamingDc = parts.gpu * 0.85 + parts.cpu * 0.6 + (parts.motherboard + parts.ram + parts.drives + parts.fans + parts.extras);
  const gamingWall = gamingDc / efficiency;
  const idleWall = 60;
  const kWh = ((gamingWall * n(gamingHours) + idleWall * n(idleHours)) * n(days)) / 1000;
  const cost = kWh * n(pricePerKWh);
  return { gamingWall, idleWall, kWh, cost, yearly: (cost * 365) / n(days || 30) };
}
