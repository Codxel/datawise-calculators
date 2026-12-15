import { GPUS, CPUS, RESOLUTIONS, WORKLOADS } from './hardware.js';
import { balance, balanceByResolution, matchingPart } from './bottleneck.js';
import { $, bindForm, readForm, formatPct, escapeHtml } from '../shared/dom.js';

const options = (list) => list.map((p, i) => `<option value="${i}">${escapeHtml(p.name)}</option>`).join('');
$('cpu').innerHTML = options(CPUS);
$('gpu').innerHTML = options(GPUS);
$('resolution').innerHTML = Object.entries(RESOLUTIONS).map(([k, r]) => `<option value="${k}">${r.label}</option>`).join('');
$('workload').innerHTML = Object.entries(WORKLOADS).map(([k, w]) => `<option value="${k}">${escapeHtml(w.label)}</option>`).join('');
$('cpu').value = String(CPUS.findIndex((c) => c.name.includes('7600X')) >= 0 ? CPUS.findIndex((c) => c.name.includes('7600X')) : 6);
$('gpu').value = String(GPUS.findIndex((g) => g.name.includes('5070 Ti')));
$('resolution').value = '1440p';

function update() {
  const f = readForm($('bn-form'));
  const cpu = CPUS[+f.cpu];
  const gpu = GPUS[+f.gpu];
  const r = balance(cpu, gpu, f.resolution, f.workload);
  $('limiter').textContent = r.balanced ? 'Balanced' : r.limiter === 'cpu' ? 'CPU' : 'GPU';
  $('unused').textContent = formatPct(r.bottleneck, 0);

  const v = $('bn-verdict');
  if (r.balanced) {
    v.className = 'verdict';
    v.textContent = `Well matched at ${RESOLUTIONS[f.resolution].label}: neither part waits more than 10% of the time.`;
  } else if (r.limiter === 'gpu') {
    v.className = 'verdict';
    v.textContent = `The ${gpu.name} sets the frame rate at ${RESOLUTIONS[f.resolution].label}, and the CPU has about ${formatPct(r.bottleneck, 0)} to spare. That is the healthy way round; lower settings or a faster card raise FPS.`;
  } else {
    v.className = r.bottleneck > 0.3 ? 'verdict bad' : 'verdict warn';
    v.textContent = `The ${cpu.name} limits games at ${RESOLUTIONS[f.resolution].label}: about ${formatPct(r.bottleneck, 0)} of the ${gpu.name}'s capacity goes unused.`;
  }

  $('bn-rows').innerHTML = balanceByResolution(cpu, gpu, f.workload)
    .map((row) => `<tr${row.resolution === f.resolution ? ' class="best"' : ''}><td>${RESOLUTIONS[row.resolution].label}</td><td>${row.balanced ? 'Balanced' : row.limiter.toUpperCase()}</td><td class="num">${formatPct(row.bottleneck, 0)}</td><td><div class="bar"><span style="width:${Math.round((1 - row.bottleneck) * 100)}%"></span></div></td></tr>`)
    .join('');

  const note = $('bn-upgrade');
  if (r.balanced) note.textContent = '';
  else if (r.limiter === 'cpu') {
    const wl = WORKLOADS[f.workload].cpuScale;
    const pick = matchingPart(CPUS, r.gpuCap, wl);
    note.textContent = pick.perf > cpu.perf ? `Smallest CPU upgrade that balances this card here: ${pick.name}.` : 'Even the fastest CPU listed would still hold this card back here; play at a higher resolution to use it fully.';
  } else {
    const pick = matchingPart(GPUS, r.cpuCap, RESOLUTIONS[f.resolution].gpuScale);
    note.textContent = pick.perf > gpu.perf ? `To use all of this CPU at ${RESOLUTIONS[f.resolution].label}, a card around the ${pick.name} would match it.` : '';
  }
}

bindForm($('bn-form'), update);
