import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CPUS, GPUS } from '../src/pc/hardware.js';
import { balance, balanceByResolution } from '../src/pc/bottleneck.js';
import { systemLoad, recommendPsu, runningCost, PSU_SIZES } from '../src/pc/psu.js';

const cpu = (name) => CPUS.find((c) => c.name.includes(name));
const gpu = (name) => GPUS.find((g) => g.name.includes(name));

test('catalog entries are complete and unique', () => {
  for (const list of [CPUS, GPUS]) {
    const names = new Set(list.map((p) => p.name));
    assert.equal(names.size, list.length);
    for (const p of list) assert.ok(p.perf > 0 && p.watts > 0, p.name);
  }
});

test('top pair is GPU-limited at 4K and CPU-limited at 1080p', () => {
  const rows = balanceByResolution(cpu('9800X3D'), gpu('RTX 4090'));
  assert.equal(rows.find((r) => r.resolution === '4k').limiter, 'gpu');
  assert.equal(rows.find((r) => r.resolution === '1080p').limiter, 'cpu');
});

test('an old CPU holds back a fast GPU', () => {
  const r = balance(cpu('Ryzen 5 2600'), gpu('RTX 5080'), '1440p');
  assert.equal(r.limiter, 'cpu');
  assert.ok(r.bottleneck > 0.4);
  assert.equal(balance(cpu('9800X3D'), gpu('GTX 1650'), '1080p').limiter, 'gpu');
});

test('PSU recommendation keeps peak load near 70%', () => {
  const load = systemLoad({ cpuWatts: 162, gpuWatts: 450 });
  assert.equal(load.peak, 162 + 450 + 50 + 10 + 16 + 12 + 15);
  const rec = recommendPsu(load.peak);
  assert.ok(PSU_SIZES.includes(rec.size));
  assert.ok(rec.loadAtSize <= 0.7);
  assert.ok(rec.minimum <= rec.size);
});

test('running cost scales with hours and price', () => {
  const { parts } = systemLoad({ cpuWatts: 100, gpuWatts: 200 });
  const a = runningCost({ parts, efficiency: 0.9, gamingHours: 2, pricePerKWh: 0.15 });
  const b = runningCost({ parts, efficiency: 0.9, gamingHours: 4, pricePerKWh: 0.15 });
  assert.ok(Math.abs(b.cost - 2 * a.cost) < 1e-9);
  assert.ok(a.gamingWall > 0 && a.kWh > 0);
});
