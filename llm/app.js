(function(){
const D=window.LLM_DATA, $=id=>document.getElementById(id);
D.gpus.forEach((g,i)=>{const o=document.createElement('option');o.value=i;o.textContent=g[0];$('gpu').appendChild(o)});
D.rams.forEach((r,i)=>{const o=document.createElement('option');o.value=i;o.textContent=r[0];$('ramtype').appendChild(o)});
$('gpu').value=D.gpus.findIndex(g=>g[0].includes('4060 Ti 16GB'));$('ramtype').value=D.rams.findIndex(r=>r[0].startsWith('DDR5-5600'));
let tab='ollama',results=[],sel=0;
function calc(){
  const g=D.gpus[$('gpu').value],n=+$('ngpu').value||1,ram=+$('ram').value||0,os=$('os').value,ctx=+$('ctx').value,kvf=+$('kv').value,
        minS=+$('minspeed').value||1,spill=$('spill').value==='Yes',use=$('use').value,type=g[3];
  const gpuMem=type==='Unified'?ram*(ram>=36?0.75:0.65):type==='Discrete'?Math.max(0,g[1]*n-0.8):0;
  const ramMem=(type==='Unified'||!spill)?0:Math.max(0,ram-(os==='Windows'?6:3));
  const gbw=g[2], cbw=type==='Unified'?g[2]:D.rams[$('ramtype').value][1];
  $('seen').textContent=`Usable GPU memory: ${gpuMem.toFixed(1)} GB · Usable RAM for spill: ${ramMem.toFixed(1)} GB · GPU bandwidth: ${gbw} GB/s · RAM bandwidth: ${cbw} GB/s`;
  results=[];
  D.models.forEach(m=>{
    const c=Math.min(ctx,m.maxctx), kv=m.kv*c*kvf/1048576;
    let q=use==='docs'?m.general+(m.maxctx>=65536?4:0):m[use]; if(!q) return;
    const tot=b=>(m.fixed?m.fixed:m.params*b/8)+kv+0.8;
    let quant='',total=0;
    if(m.fixed){ if(tot(0)<=gpuMem+ramMem){quant='native';total=tot(0);} }
    else { for(const [qn,b] of D.quants){ if(tot(b)<=gpuMem){quant=qn;total=tot(b);break;} }
      if(!quant){ const q4=D.quants[3],q3=D.quants[4];
        if(tot(q4[1])<=gpuMem+ramMem){quant='Q4_K_M';total=tot(q4[1]);} else if(tot(q3[1])<=gpuMem+ramMem){quant='Q3_K_M';total=tot(q3[1]);} } }
    if(!quant) return;
    const mode=total<=gpuMem?'Full GPU':(gpuMem<1?'CPU only':'GPU + CPU');
    const w=total-kv-0.8, f=mode==='Full GPU'?1:(gpuMem<1?0:Math.max(0,Math.min(1,(gpuMem-kv-0.8)/w)));
    const act=w*m.active/m.params;
    const t=(f>0&&gbw>0?f*act/(gbw*0.7):0)+(f<1?(1-f)*act/(cbw*0.6):0), speed=t>0?1/t:0;
    if(speed<minS) return;
    const pen=({Q5_K_M:-1,Q4_K_M:-2,Q3_K_M:-6}[quant]||0)-(mode==='Full GPU'?0:3);
    const moe=m.active<m.params*0.6, gl=mode==='Full GPU'?m.layers:Math.floor(m.layers*f), cpuMoe=mode==='Full GPU'?0:Math.min(m.layers,Math.ceil(m.layers*(1-f)*1.15));
    results.push({m,quant,mode,total,speed,score:q+pen,c,gl,moe,cpuMoe});
  });
  results.sort((a,b)=>b.score-a.score||b.speed-a.speed); results=results.slice(0,10); sel=0; render();
}
function render(){
  $('rows').innerHTML=results.map((r,i)=>`<tr data-i="${i}" class="${i===sel?'sel':''}"><td>${i+1}</td><td>${r.m.name}</td><td><code>${r.m.tag}</code></td><td>${r.quant}</td><td><span class="pill ${r.mode==='Full GPU'?'full':r.mode==='CPU only'?'cpu':'part'}">${r.mode}</span></td><td>${r.total.toFixed(1)}</td><td>${Math.round(r.speed)}</td></tr>`).join('');
  $('empty').textContent=results.length?'':'No model fits. Lower the context length, use q4_0 KV cache, lower the minimum speed or allow spilling into RAM.';
  document.querySelectorAll('#rows tr').forEach(tr=>tr.onclick=()=>{sel=+tr.dataset.i;render()});
  cmd();
}
function cmd(){
  const r=results[sel]; if(!r){$('cmd').textContent='';$('settings-title').textContent='Settings';return;}
  $('settings-title').textContent='Settings for '+r.m.name;
  const kvn=$('kv').selectedOptions[0].text, cores=$('cores').value, full=r.mode==='Full GPU', cpu=r.mode==='CPU only', fam=r.m.tag.split(':')[0];
  let s='';
  if(tab==='ollama'){
    s=`ollama run ${r.m.tag}\n\n`+(r.quant==='Q4_K_M'||r.quant==='native'?`# The default tag is already ${r.quant}.\n`:`# For ${r.quant}: pick the matching tag at ollama.com/library/${fam}/tags\n# or run a GGUF: ollama run hf.co/<user>/<repo>-GGUF:${r.quant}\n`)+
      `\n# Modelfile\nFROM ${r.m.tag}\nPARAMETER num_ctx ${r.c}\n`+(full?'':`PARAMETER num_gpu ${r.gl}\n`)+`PARAMETER num_thread ${cores}\n\n# Server environment\nOLLAMA_FLASH_ATTENTION=1\nOLLAMA_KV_CACHE_TYPE=${kvn}\nOLLAMA_CONTEXT_LENGTH=${r.c}\nOLLAMA_HOST=127.0.0.1`;
  } else if(tab==='llamacpp'){
    const ngl=cpu?'0':(full||r.moe?'all':r.gl);
    s=`llama-server -hf <user>/<repo>-GGUF:${r.quant==='native'?'MXFP4':r.quant} -c ${r.c} -ngl ${ngl}`+(!full&&!cpu&&r.moe?` --n-cpu-moe ${r.cpuMoe}`:'')+` -fa on -ctk ${kvn} -ctv ${kvn} -t ${cores} --host 127.0.0.1 --port 8080`+
      `\n\n# `+(cpu?'Runs entirely on the CPU.':full?'Everything fits on the GPU.':r.moe?`MoE: attention on GPU, expert weights of ${r.cpuMoe} layers on CPU.`:`Partial offload: ${r.gl} of ${r.m.layers} layers on the GPU.`);
  } else {
    s=`Search: ${r.m.name} -> file ending in ${r.quant==='native'?'MXFP4':r.quant}.gguf\nGPU Offload: `+(cpu?'0 (CPU only)':(full||r.moe?`Max (${r.m.layers}/${r.m.layers})`:`${r.gl} / ${r.m.layers}`))+(!full&&!cpu&&r.moe?'\nForce model expert weights onto CPU: On':'')+
      `\nContext Length: ${r.c}\nFlash Attention: On\nK / V cache quantization: ${kvn}\nCPU Thread Pool Size: ${cores}`;
  }
  $('cmd').textContent=s;
}
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.classList.remove('on'));b.classList.add('on');tab=b.dataset.t;cmd()});
document.querySelectorAll('select,input').forEach(e=>e.addEventListener('input',calc));
calc();
})();
