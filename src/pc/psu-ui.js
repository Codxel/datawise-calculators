import { GPUS, CPUS } from './hardware.js';
import { systemLoad, recommendPsu, runningCost } from './psu.js';
import { $, bindForm, readForm, formatMoney, formatNumber, formatPct, renderRows, escapeHtml } from '../shared/dom.js';

const options = (list) => list.map((p, i) => `<option value="${i}">${escapeHtml(p.name)} (${p.watts} W)</option>`).join('');
$('cpu').innerHTML = options(CPUS);
$('gpu').innerHTML = options(GPUS);
$('gpu').value = String(Math.max(0, GPUS.findIndex((g) => g.name.includes('5070 Ti'))));
const w = (v) => `${formatNumber(v)} W`;

function update() {
  const f = readForm($('psu-form'));
  const cpu = CPUS[+f.cpu];
  const gpu = GPUS[+f.gpu];
  const load = systemLoad({ ...f, cpuWatts: cpu.watts, gpuWatts: gpu.watts });
  const rec = recommendPsu(load.peak);
  const cost = runningCost({ parts: load.parts, efficiency: +f.efficiency, gamingHours: f.gamingHours, idleHours: f.idleHours, pricePerKWh: f.pricePerKWh });
  $('size').textContent = w(rec.size);
  $('peak').textContent = w(load.peak);
  $('minimum').textContent = w(rec.minimum);
  $('monthly').textContent = formatMoney(cost.cost, 'USD', 2);
  const p = load.parts;
  renderRows($('psu-rows'), [
    [`CPU: ${cpu.name}`, w(p.cpu)],
    [`GPU: ${gpu.name}${+f.gpuCount > 1 ? ` × ${f.gpuCount}` : ''}`, w(p.gpu)],
    ['Motherboard, memory, drives, fans, extras', w(p.motherboard + p.ram + p.drives + p.fans + p.extras)],
    ['Peak draw', w(load.peak), true],
    ['Wall power while gaming', w(cost.gamingWall)],
    ['Energy per month', `${formatNumber(cost.kWh, 1)} kWh`],
    ['Electricity per year', formatMoney(cost.yearly, 'USD', 0)],
  ]);
  $('psu-note').textContent = `A ${rec.size} W unit runs at ${formatPct(rec.loadAtSize, 0)} at peak. Below ${rec.minimum} W, power spikes can shut the PC down.`;
}

bindForm($('psu-form'), update);
