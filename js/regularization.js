/* ══════════════════════════════════════════
   REGULARIZATION LAB (L1 / L2)
   ══════════════════════════════════════════ */
function renderRegularization(root) {
  let lambda1=0, lambda2=0, nWeights=8;
  let weights=Array.from({length:nWeights},()=>(Math.random()-0.5)*4);

  root.innerHTML=`
  <div class="lab-page">
    ${backBtn('L1 & L2 Regularization', '⚖️')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:520px;">
        <canvas id="reg-canvas"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          L1 pushes weights to zero (sparsity). L2 shrinks weights smoothly.
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>📌 λ₁ (L1 / Lasso)</h4>
          <div class="slider-row">
            <label>λ₁ <span class="val" id="l1-val">0.00</span></label>
            <input type="range" id="reg-l1" min="0" max="1" step="0.01" value="0" oninput="regUpdate()">
          </div>
        </div>
        <div class="control-card">
          <h4>📌 λ₂ (L2 / Ridge)</h4>
          <div class="slider-row">
            <label>λ₂ <span class="val" id="l2-val">0.00</span></label>
            <input type="range" id="reg-l2" min="0" max="1" step="0.01" value="0" oninput="regUpdate()">
          </div>
        </div>
        <div class="control-card">
          <button class="btn btn-ghost btn-sm" onclick="regNewWeights()">🎲 New Weights</button>
          <button class="btn btn-primary btn-sm" style="margin-left:0.5rem;" onclick="regAnimate()">▶ Animate Shrink</button>
        </div>
        <div class="control-card">
          <h4>📐 Penalty Formula</h4>
          <div class="formula-box" id="reg-formula"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
          <div class="output-display">
            <div class="output-label">L1 Penalty</div>
            <div class="output-val" id="reg-l1-pen" style="font-size:1.5rem;color:var(--amber)">—</div>
          </div>
          <div class="output-display">
            <div class="output-label">L2 Penalty</div>
            <div class="output-val" id="reg-l2-pen" style="font-size:1.5rem;color:var(--cyan)">—</div>
          </div>
        </div>
        <div class="control-card">
          <h4>💡 Key Difference</h4>
          <div style="font-size:0.82rem;color:var(--text-secondary);line-height:1.8;">
            <b style="color:#FCD34D">L1 (Lasso)</b>: |w| → produces <b>sparse</b> weights (exact zeros)<br>
            <b style="color:#67E8F9">L2 (Ridge)</b>: w² → <b>shrinks</b> weights smoothly, rarely zero
          </div>
        </div>
      </div>
    </div>
  </div>`;

  const canvas=document.getElementById('reg-canvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.parentElement.clientWidth-48;
  canvas.height=440;
  const W=canvas.width,H=canvas.height;

  let regWeights=[...weights];

  function applyReg(w,l1,l2){
    // Simulate one gradient step of regularization
    return w.map(v=>{
      let nv=v;
      // L2: w *= (1-2*lambda2)
      nv=nv*(1-2*l2);
      // L1: soft-threshold
      if(l1>0) nv=Math.sign(nv)*Math.max(0,Math.abs(nv)-l1);
      return nv;
    });
  }

  function regUpdate(){
    lambda1=parseFloat(document.getElementById('reg-l1').value);
    lambda2=parseFloat(document.getElementById('reg-l2').value);
    document.getElementById('l1-val').textContent=lambda1.toFixed(2);
    document.getElementById('l2-val').textContent=lambda2.toFixed(2);
    regWeights=applyReg(weights,lambda1,lambda2);
    const p1=lambda1*regWeights.reduce((s,v)=>s+Math.abs(v),0);
    const p2=lambda2*regWeights.reduce((s,v)=>s+v**2,0);
    document.getElementById('reg-l1-pen').textContent=p1.toFixed(3);
    document.getElementById('reg-l2-pen').textContent=p2.toFixed(3);
    renderKatex(document.getElementById('reg-formula'),
      `L=L_{\\text{data}}+\\lambda_1\\|w\\|_1+\\lambda_2\\|w\\|_2^2`);
    draw();
  }

  function draw(){
    ctx.clearRect(0,0,W,H);
    const n=weights.length;
    const pad=60,barW=(W-2*pad)/(n*2.5),gap=10;
    const zeroY=H/2+40;
    const scale=(H/2-pad-40);

    ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='12px Inter';ctx.textAlign='center';
    ctx.fillText('Original Weights',pad+n*(barW+gap)/2,pad-10);
    ctx.fillText('Regularized Weights',W-pad-n*(barW+gap)/2,pad-10);

    // Zero line
    [pad+n*(barW+gap)/2-50, W-pad-n*(barW+gap)/2-50].forEach((ox)=>{
      ctx.strokeStyle='rgba(255,255,255,0.15)';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(ox,zeroY);ctx.lineTo(ox+n*(barW+gap),zeroY);ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='10px JetBrains Mono';ctx.textAlign='left';
      ctx.fillText('0',ox-20,zeroY+4);
    });

    const ox1=pad,ox2=W/2+pad/2;
    weights.forEach((w,i)=>{
      const bh=Math.abs(w)*scale/(Math.max(...weights.map(Math.abs))+1e-8);
      const by=w>0?zeroY-bh:zeroY;
      ctx.fillStyle=w>0?'rgba(124,58,237,0.7)':'rgba(239,68,68,0.6)';
      ctx.fillRect(ox1+i*(barW+gap),by,barW,bh);
      ctx.strokeStyle='rgba(255,255,255,0.2)';ctx.lineWidth=1;
      ctx.strokeRect(ox1+i*(barW+gap),by,barW,bh);
      ctx.fillStyle='rgba(255,255,255,0.5)';ctx.font='9px JetBrains Mono';ctx.textAlign='center';
      ctx.fillText(w.toFixed(2),ox1+i*(barW+gap)+barW/2,w>0?by-4:by+bh+12);
    });

    regWeights.forEach((w,i)=>{
      const maxW=Math.max(...weights.map(Math.abs))+1e-8;
      const bh=Math.abs(w)*scale/maxW;
      const by=w>0?zeroY-bh:zeroY;
      const isZero=Math.abs(w)<0.001;
      ctx.fillStyle=isZero?'rgba(100,100,100,0.3)':(w>0?'rgba(6,182,212,0.7)':'rgba(239,68,68,0.6)');
      ctx.fillRect(ox2+i*(barW+gap),by,barW,Math.max(2,bh));
      ctx.strokeStyle=isZero?'rgba(239,68,68,0.4)':'rgba(255,255,255,0.2)';ctx.lineWidth=1;
      ctx.strokeRect(ox2+i*(barW+gap),by,barW,Math.max(2,bh));
      ctx.fillStyle='rgba(255,255,255,0.5)';ctx.font='9px JetBrains Mono';ctx.textAlign='center';
      ctx.fillText(w.toFixed(2),ox2+i*(barW+gap)+barW/2,w>0?by-4:by+Math.max(2,bh)+12);
    });

    // Arrow
    ctx.strokeStyle='rgba(255,255,255,0.3)';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(W/2-30,zeroY);ctx.lineTo(W/2+30,zeroY);ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='11px Inter';ctx.textAlign='center';
    ctx.fillText(`λ₁=${lambda1.toFixed(2)} λ₂=${lambda2.toFixed(2)}`,W/2,zeroY-10);
    ctx.fillStyle='rgba(255,255,255,0.4)';
    ctx.fillText('Regularize →',W/2,zeroY+20);

    // Sparsity count
    const zeros=regWeights.filter(w=>Math.abs(w)<0.001).length;
    ctx.fillStyle='rgba(245,158,11,0.7)';ctx.font='11px Inter';ctx.textAlign='center';
    ctx.fillText(`${zeros}/${n} weights zeroed (L1 sparsity)`,W/2,zeroY+50);
  }

  window.regUpdate=regUpdate;
  window.regNewWeights=function(){
    weights=Array.from({length:nWeights},()=>(Math.random()-0.5)*4);
    regUpdate();
  };
  window.regAnimate=function(){
    let steps=0;
    const orig=[...weights];
    const id=setInterval(()=>{
      if(steps>30||!document.getElementById('reg-canvas')){clearInterval(id);weights=[...orig];regUpdate();return;}
      weights=weights.map((w,i)=>{
        let nv=w*(1-2*lambda2*0.03);
        if(lambda1>0) nv=Math.sign(nv)*Math.max(0,Math.abs(nv)-lambda1*0.03);
        return nv;
      });
      regWeights=[...weights];
      const p1=lambda1*regWeights.reduce((s,v)=>s+Math.abs(v),0);
      const p2=lambda2*regWeights.reduce((s,v)=>s+v**2,0);
      document.getElementById('reg-l1-pen').textContent=p1.toFixed(3);
      document.getElementById('reg-l2-pen').textContent=p2.toFixed(3);
      draw();
      steps++;
    },80);
  };

  regUpdate();
}
