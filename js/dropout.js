/* ══════════════════════════════════════════
   DROPOUT & BATCH NORM LAB
   ══════════════════════════════════════════ */
function renderDropout(root) {
  let dropRate=0.5, training=true, bnOn=false;
  let droppedMask=[];
  let layers=[4,6,6,3];

  root.innerHTML=`
  <div class="lab-page">
    ${backBtn('Dropout & Batch Normalization', '💧')}
    <div class="tab-bar" style="max-width:400px;margin:0 auto 1.5rem;">
      <button class="tab active" id="tab-drop" onclick="doTab('drop')">💧 Dropout</button>
      <button class="tab" id="tab-bn" onclick="doTab('bn')">📊 Batch Norm</button>
    </div>
    <div id="do-drop-content">
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:520px;">
        <canvas id="do-canvas"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          ⚫ Grey neurons are <b>dropped</b> (zeroed out) randomly each forward pass.
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>💧 Dropout Rate p</h4>
          <div class="slider-row">
            <label>p (prob drop) <span class="val" id="do-rate-val">0.50</span></label>
            <input type="range" id="do-rate" min="0" max="0.9" step="0.05" value="0.5" oninput="doUpdate()">
          </div>
        </div>
        <div class="control-card">
          <h4>🔄 Mode</h4>
          <div style="display:flex;gap:0.5rem;">
            <button class="btn btn-primary" id="mode-train" onclick="setMode(true)">🏋️ Train</button>
            <button class="btn btn-ghost" id="mode-infer" onclick="setMode(false)">🔮 Inference</button>
          </div>
          <p id="mode-note" style="font-size:0.8rem;margin-top:0.5rem;color:var(--text-muted);">
            Training: neurons randomly dropped. Inference: all neurons active, scaled by (1-p).
          </p>
        </div>
        <div class="control-card">
          <button class="btn btn-ghost" style="width:100%;" onclick="doReshuffle()">🎲 New Mask</button>
        </div>
        <div class="control-card">
          <h4>📐 Dropout Formula</h4>
          <div class="formula-box" id="do-formula"></div>
        </div>
        <div class="control-card">
          <h4>📊 Active Neurons</h4>
          <div class="output-val" id="do-active" style="font-family:var(--font-mono);font-size:1.5rem;color:var(--green);"></div>
        </div>
        <div class="control-card">
          <h4>💡 Why Dropout?</h4>
          <p style="font-size:0.82rem;">Prevents co-adaptation of neurons. Each neuron can't rely on others → more robust representations → reduces overfitting.</p>
        </div>
      </div>
    </div>
    </div>
    <div id="do-bn-content" style="display:none;">
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:520px;">
        <canvas id="bn-canvas"></canvas>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>📊 Batch Size</h4>
          <div class="slider-row">
            <label>N <span class="val" id="bn-batch-val">8</span></label>
            <input type="range" id="bn-batch" min="2" max="32" step="2" value="8" oninput="bnUpdate()">
          </div>
        </div>
        <div class="control-card">
          <h4>📐 BN Formula</h4>
          <div class="formula-box" id="bn-formula"></div>
        </div>
        <div class="control-card">
          <h4>📊 Stats</h4>
          <div style="font-family:var(--font-mono);font-size:0.8rem;line-height:2;">
            μ = <span id="bn-mu" style="color:var(--cyan);">—</span><br>
            σ² = <span id="bn-var" style="color:var(--amber);">—</span>
          </div>
        </div>
      </div>
    </div>
    </div>
  </div>`;

  function doTab(t){
    document.getElementById('tab-drop').classList.toggle('active',t==='drop');
    document.getElementById('tab-bn').classList.toggle('active',t==='bn');
    document.getElementById('do-drop-content').style.display=t==='drop'?'':'none';
    document.getElementById('do-bn-content').style.display=t==='bn'?'':'none';
    if(t==='bn') bnUpdate();
  }
  window.doTab=doTab;

  // ── DROPOUT ──
  function genMask(){
    const p=parseFloat(document.getElementById('do-rate').value);
    droppedMask=layers.map((n,l)=>l===0||l===layers.length-1
      ?Array(n).fill(true)
      :Array.from({length:n},()=>Math.random()>p));
  }

  function doUpdate(){
    const p=parseFloat(document.getElementById('do-rate').value);
    document.getElementById('do-rate-val').textContent=p.toFixed(2);
    genMask();
    drawDropout();
  }

  function drawDropout(){
    const el=document.getElementById('do-canvas');
    if(!el)return;
    const ctx_=el.getContext('2d');
    el.width=el.parentElement.clientWidth-48;
    el.height=440;
    const W_=el.width,H_=el.height;
    ctx_.clearRect(0,0,W_,H_);
    const nl=layers.length,xStep=W_/(nl+1),nodeR=20;

    // Edges
    for(let l=0;l<nl-1;l++){
      const fH_=H_/(layers[l]+1),tH_=H_/(layers[l+1]+1);
      for(let fi=0;fi<layers[l];fi++){
        for(let ti=0;ti<layers[l+1];ti++){
          const active=droppedMask[l][fi]&&droppedMask[l+1][ti];
          ctx_.beginPath();
          ctx_.moveTo(xStep*(l+1)+nodeR,fH_*(fi+1));
          ctx_.lineTo(xStep*(l+2)-nodeR,tH_*(ti+1));
          ctx_.strokeStyle=active?'rgba(6,182,212,0.15)':'rgba(255,255,255,0.03)';
          ctx_.lineWidth=0.8;ctx_.stroke();
        }
      }
    }

    // Neurons
    let totalActive=0;
    layers.forEach((n,l)=>{
      const yH=H_/(n+1);
      for(let ni=0;ni<n;ni++){
        const active=droppedMask[l]&&droppedMask[l][ni];
        const cx_=xStep*(l+1),cy=yH*(ni+1);
        if(active) totalActive++;
        const col=active?'rgba(124,58,237,0.8)':'rgba(100,100,100,0.3)';
        const sBl=active?10:0;
        ctx_.beginPath();ctx_.arc(cx_,cy,nodeR,0,Math.PI*2);
        ctx_.fillStyle=col;
        ctx_.shadowColor='#7C3AED';ctx_.shadowBlur=sBl;
        ctx_.fill();ctx_.shadowBlur=0;
        if(!active){
          // Cross
          ctx_.strokeStyle='rgba(239,68,68,0.5)';ctx_.lineWidth=2;
          ctx_.beginPath();ctx_.moveTo(cx_-8,cy-8);ctx_.lineTo(cx_+8,cy+8);ctx_.stroke();
          ctx_.beginPath();ctx_.moveTo(cx_+8,cy-8);ctx_.lineTo(cx_-8,cy+8);ctx_.stroke();
        }
      }
    });

    const total=layers.reduce((s,n)=>s+n,0);
    document.getElementById('do-active').textContent=`${totalActive}/${total} active`;

    renderKatex(document.getElementById('do-formula'),
      training
        ?`y=\\frac{x\\cdot \\text{mask}}{1-p},\\ \\text{mask}\\sim\\text{Bernoulli}(1-p)`
        :`y=x\\text{ (all neurons active at inference)}`);

    // Layer labels
    ['Input','Hidden','Hidden','Output'].slice(0,nl).forEach((lb,l)=>{
      ctx_.fillStyle='rgba(255,255,255,0.3)';ctx_.font='11px Inter';ctx_.textAlign='center';
      ctx_.fillText(lb,xStep*(l+1),H_-8);
    });
  }

  window.setMode=function(train){
    training=train;
    const p=parseFloat(document.getElementById('do-rate').value);
    document.getElementById('mode-train').className='btn '+(train?'btn-primary':'btn-ghost');
    document.getElementById('mode-infer').className='btn '+(train?'btn-ghost':'btn-primary');
    if(!train) droppedMask=layers.map(n=>Array(n).fill(true));
    else genMask();
    drawDropout();
  };
  window.doReshuffle=function(){ genMask(); drawDropout(); };
  window.doUpdate=doUpdate;

  // ── BATCH NORM ──
  function bnUpdate(){
    const n=parseInt(document.getElementById('bn-batch').value);
    document.getElementById('bn-batch-val').textContent=n;
    const raw=Array.from({length:n},()=>(Math.random()-0.5)*6+2);
    const mu=raw.reduce((s,v)=>s+v,0)/n;
    const va=raw.reduce((s,v)=>s+(v-mu)**2,0)/n;
    const normed=raw.map(v=>(v-mu)/Math.sqrt(va+1e-8));
    document.getElementById('bn-mu').textContent=mu.toFixed(3);
    document.getElementById('bn-var').textContent=va.toFixed(3);

    renderKatex(document.getElementById('bn-formula'),
      `\\hat{x}=\\frac{x-\\mu_B}{\\sqrt{\\sigma_B^2+\\epsilon}},\\ \\mu=${mu.toFixed(2)},\\ \\sigma^2=${va.toFixed(2)}`);

    drawBN(raw,normed);
  }

  function drawBN(raw,normed){
    const el=document.getElementById('bn-canvas');
    if(!el)return;
    const ctx_=el.getContext('2d');
    el.width=el.parentElement.clientWidth-48;
    el.height=440;
    const W_=el.width,H_=el.height;
    ctx_.clearRect(0,0,W_,H_);

    const pad=50,barW=18,gap=4;
    const leftX=pad, rightX=W_/2+40;
    const maxVal=Math.max(Math.abs(...raw),3)*1.2;

    function drawBars(data,ox,label,color){
      ctx_.fillStyle='rgba(255,255,255,0.3)';ctx_.font='12px Inter';ctx_.textAlign='center';
      ctx_.fillText(label,ox+data.length*(barW+gap)/2,pad-14);
      const zeroY=H_/2;
      // Zero line
      ctx_.strokeStyle='rgba(255,255,255,0.2)';ctx_.lineWidth=1;
      ctx_.beginPath();ctx_.moveTo(ox,zeroY);ctx_.lineTo(ox+data.length*(barW+gap),zeroY);ctx_.stroke();

      data.forEach((v,i)=>{
        const scale=(H_/2-pad)/maxVal;
        const barH=Math.abs(v)*scale;
        const by=v>0?zeroY-barH:zeroY;
        ctx_.fillStyle=color+(0.2+Math.min(0.7,Math.abs(v)*0.1)+')');
        ctx_.fillRect(ox+i*(barW+gap),by,barW,barH);
        ctx_.strokeStyle=color+'0.7)';ctx_.lineWidth=1;
        ctx_.strokeRect(ox+i*(barW+gap),by,barW,barH);
        ctx_.fillStyle='rgba(255,255,255,0.5)';ctx_.font='9px JetBrains Mono';ctx_.textAlign='center';
        ctx_.fillText(v.toFixed(1),ox+i*(barW+gap)+barW/2,v>0?by-3:by+barH+10);
      });
    }

    drawBars(raw,   leftX, 'Before BN (raw)',     'rgba(239,68,68,');
    drawBars(normed,rightX,'After BN (normalized)','rgba(16,185,129,');

    ctx_.strokeStyle='rgba(6,182,212,0.5)';ctx_.lineWidth=2;
    ctx_.beginPath();ctx_.moveTo(leftX+raw.length*(barW+gap)+10,H_/2);
    ctx_.lineTo(rightX-10,H_/2);ctx_.stroke();
    ctx_.fillStyle='rgba(6,182,212,0.5)';ctx_.font='11px Inter';ctx_.textAlign='center';
    ctx_.fillText('BN →',(leftX+raw.length*(barW+gap)+rightX)/2,H_/2-10);
  }

  window.bnUpdate=bnUpdate;
  genMask();
  drawDropout();
}
