/**
 * PC parts for the bottleneck and power supply calculators.
 *
 * `perf` is a relative performance index. GPUs: average 1440p raster frame
 * rate across modern games, RTX 4090 = 100. CPUs: average 1080p gaming frame
 * rate with a top GPU, Ryzen 7 9800X3D = 100. Both are rounded editorial
 * summaries of public review averages (December 2026), good to about ±10%.
 * `watts`: GPU total board power, CPU peak package power under a heavy load
 * (both from vendor specs).
 */

export const GPUS = [
  { name: 'NVIDIA RTX 5090', perf: 128, watts: 575 },
  { name: 'NVIDIA RTX 4090', perf: 100, watts: 450 },
  { name: 'NVIDIA RTX 5080', perf: 82, watts: 360 },
  { name: 'NVIDIA RTX 4080 / 4080 Super', perf: 77, watts: 320 },
  { name: 'NVIDIA RTX 5070 Ti', perf: 72, watts: 300 },
  { name: 'NVIDIA RTX 4070 Ti Super', perf: 64, watts: 285 },
  { name: 'NVIDIA RTX 5070', perf: 58, watts: 250 },
  { name: 'NVIDIA RTX 3090 / 3090 Ti', perf: 56, watts: 350 },
  { name: 'NVIDIA RTX 4070 / 4070 Super', perf: 52, watts: 220 },
  { name: 'NVIDIA RTX 3080 12GB', perf: 50, watts: 350 },
  { name: 'NVIDIA RTX 3080 10GB', perf: 47, watts: 320 },
  { name: 'NVIDIA RTX 5060 Ti 16GB', perf: 42, watts: 180 },
  { name: 'NVIDIA RTX 3070', perf: 38, watts: 220 },
  { name: 'NVIDIA RTX 5060', perf: 36, watts: 145 },
  { name: 'NVIDIA RTX 4060 Ti', perf: 35, watts: 165 },
  { name: 'NVIDIA RTX 2080 Ti', perf: 34, watts: 250 },
  { name: 'NVIDIA RTX 3060 Ti', perf: 33, watts: 200 },
  { name: 'NVIDIA RTX 4060', perf: 29, watts: 115 },
  { name: 'NVIDIA RTX 2070 / 2070 Super', perf: 27, watts: 215 },
  { name: 'NVIDIA RTX 3060 12GB', perf: 25, watts: 170 },
  { name: 'NVIDIA RTX 3050 8GB', perf: 17, watts: 130 },
  { name: 'NVIDIA RTX 2060', perf: 20, watts: 160 },
  { name: 'NVIDIA GTX 1660 Super', perf: 15, watts: 125 },
  { name: 'NVIDIA GTX 1650', perf: 9, watts: 75 },
  { name: 'AMD RX 7900 XTX', perf: 78, watts: 355 },
  { name: 'AMD RX 9070 XT', perf: 70, watts: 304 },
  { name: 'AMD RX 7900 XT', perf: 67, watts: 315 },
  { name: 'AMD RX 9070', perf: 62, watts: 220 },
  { name: 'AMD RX 7800 XT', perf: 52, watts: 263 },
  { name: 'AMD RX 6800 / 6800 XT', perf: 49, watts: 280 },
  { name: 'AMD RX 9060 XT 16GB', perf: 40, watts: 160 },
  { name: 'AMD RX 6700 XT', perf: 32, watts: 230 },
  { name: 'AMD RX 7600', perf: 27, watts: 165 },
  { name: 'AMD RX 6600 / 6600 XT', perf: 24, watts: 160 },
  { name: 'Intel Arc B580', perf: 31, watts: 190 },
  { name: 'Intel Arc A770', perf: 27, watts: 225 },
];

export const CPUS = [
  { name: 'AMD Ryzen 7 9800X3D', perf: 100, watts: 162 },
  { name: 'AMD Ryzen 9 9950X3D', perf: 99, watts: 200 },
  { name: 'AMD Ryzen 7 7800X3D', perf: 90, watts: 120 },
  { name: 'Intel Core i9-14900K', perf: 86, watts: 253 },
  { name: 'AMD Ryzen 9 9950X', perf: 84, watts: 230 },
  { name: 'Intel Core i7-14700K', perf: 83, watts: 253 },
  { name: 'Intel Core Ultra 9 285K', perf: 82, watts: 250 },
  { name: 'AMD Ryzen 7 9700X', perf: 80, watts: 120 },
  { name: 'AMD Ryzen 9 7950X', perf: 80, watts: 230 },
  { name: 'Intel Core Ultra 7 265K', perf: 78, watts: 250 },
  { name: 'Intel Core i5-14600K', perf: 78, watts: 181 },
  { name: 'AMD Ryzen 5 9600X', perf: 76, watts: 120 },
  { name: 'AMD Ryzen 7 7700X', perf: 75, watts: 142 },
  { name: 'AMD Ryzen 7 5800X3D', perf: 75, watts: 142 },
  { name: 'Intel Core Ultra 5 245K', perf: 72, watts: 159 },
  { name: 'AMD Ryzen 5 7600', perf: 71, watts: 88 },
  { name: 'AMD Ryzen 7 5700X3D', perf: 70, watts: 142 },
  { name: 'Intel Core i5-13400F', perf: 65, watts: 148 },
  { name: 'AMD Ryzen 7 5800X / 5700X', perf: 64, watts: 142 },
  { name: 'Intel Core i5-12400F', perf: 61, watts: 117 },
  { name: 'AMD Ryzen 5 5600 / 5600X', perf: 60, watts: 76 },
  { name: 'Intel Core i3-12100F', perf: 50, watts: 89 },
  { name: 'Intel Core i7-9700K', perf: 50, watts: 150 },
  { name: 'Intel Core i7-8700K', perf: 46, watts: 150 },
  { name: 'AMD Ryzen 5 3600', perf: 45, watts: 88 },
  { name: 'Intel Core i5-10400F', perf: 45, watts: 134 },
  { name: 'AMD Ryzen 5 2600', perf: 36, watts: 88 },
];

/**
 * How many "frames" a GPU index point is worth at each resolution, relative
 * to one CPU index point. Tuned so an RTX 4090 with a 9800X3D is lightly
 * CPU-limited at 1440p and clearly GPU-limited at 4K, as reviews show.
 */
export const RESOLUTIONS = {
  '1080p': { label: '1080p', gpuScale: 1.6 },
  '1440p': { label: '1440p', gpuScale: 1.15 },
  '4k': { label: '4K', gpuScale: 0.62 },
};

/** Games that lean on the CPU need more CPU per frame. */
export const WORKLOADS = {
  aaa: { label: 'Typical modern games', cpuScale: 1 },
  cpuHeavy: { label: 'CPU-heavy games (strategy, simulators, high-FPS esports)', cpuScale: 0.75 },
};
