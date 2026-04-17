/* ══════════════════════════════════════════
   OVERFITTING / UNDERFITTING LAB
   ══════════════════════════════════════════ */
function renderFitting(root) {
  let degree = 1, noise = 0.3, nPoints = 30;

  root.innerHTML = `
  <div class="lab-page">
    ${backBtn('Overfitting & Underfitting', '📊')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:540px;">
        <canvas id="fit-canvas"></canvas>
        <div id="fit-status" style="text-align:center;margin-top:0.75rem;font-size:1rem;font-weight:700;"></div>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>🎚️ Polynomial Degree</h4>
          <div class="slider-row">
            <label>Degree <span class="val" id="fit-deg-val">1</span></label>
            <input type="range" id="fit-deg" min="1" max="12" step="1" value="1" oninput="fitUpdate()">
          </div>
        </div>
        <div class="control-card">
          <h4>🎲 Noise Level</h4>
          <div class="slider-row">
            <label>σ <span class="val" id="fit-noise-val">0.30</span></label>
            <input type="range" id="fit-noise" min="0" max="1" step="0.01" value="0.3" oninput="fitUpdate()">
          </div>
        </div>
        <div class="control-card">
          <h4>📍 Data Points</h4>
          <div class="slider-row">
            <label>N <span class="val" id="fit-n-val">30</span></label>
            <input type="range" id="fit-n" min="10" max="80" step="5" value="30" oninput="fitRegen()">
          </div>
          <button class="btn btn-ghost btn-sm" style="margin-top:0.5rem;" onclick="fitRegen()">🎲 New Data</button>
        </div>
        <div class="control-card">
          <h4>📉 Bias-Variance Status</h4>
          <div id="fit-label" style="font-size:1.2rem;font-weight:700;text-align:center;padding:0.5rem;border-radius:8px;"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;">
          <div class="output-display">
            <div class="output-label">Train Error</div>
            <div class="output-val" id="fit-train-err" style="font-size:1.5rem;">—</div>
          </div>
          <div class="output-display" style="border-color:rgba(239,68,68,0.3);">
            <div class="output-label">Test Error</div>
            <div class="output-val" id="fit-test-err" style="color:var(--red);font-size:1.5rem;">—</div>
          </div>
        </div>
        <div class="control-card">
          <h4>📐 Model</h4>
          <div class="formula-box" id="fit-formula" style="font-size:0.75rem;"></div>
        </div>
      </div>
    </div>
    <!-- Loss curves -->
    <div style="margin-top:1.5rem;display:grid;grid-template-columns:1fr 1fr;gap:1rem;">
      <div class="control-card">
        <h4>Train vs Test Error Across Degrees</h4>
        <canvas id="fit-curves" width="500" height="200"></canvas>
      </div>
      <div class="control-card">
        <h4>What does this mean?</h4>
        <div id="fit-explain" style="font-size:0.85rem;line-height:1.7;color:var(--text-secondary);"></div>
      </div>
    </div>
  </div>`;

  // Generate true function y = sin(2πx) + noise
  let X_train, y_train, X_test, y_test;
  function generateData() {
    const noise = parseFloat(document.getElementById('fit-noise').value);
    const n     = parseInt(document.getElementById('fit-n').value);
    X_train = Array.from({length:n}, ()=>Math.random());
    y_train = X_train.map(x=>Math.sin(2*Math.PI*x) + (Math.random()-0.5)*2*noise);
    X_test  = Array.from({length:20}, ()=>Math.random());
    y_test  = X_test.map(x=>Math.sin(2*Math.PI*x) + (Math.random()-0.5)*2*noise);
  }

  // Polynomial features
  function polyFeat(X, d) {
    return X.map(x=>Array.from({length:d+1},(_,i)=>Math.pow(x,i)));
  }

  // Least squares regression
  function fitPoly(X, y, d) {
    const Phi = polyFeat(X, d);
    const n = X.length, m = d+1;
    // Normal equations: w = (Phi^T Phi)^{-1} Phi^T y
    // Build Phi^T Phi and Phi^T y
    const AtA = Array.from({length:m},()=>Array(m).fill(0));
    const Aty = Array(m).fill(0);
    for (let i=0;i<n;i++) {
      for (let r=0;r<m;r++) {
        Aty[r] += Phi[i][r]*y[i];
        for (let c=0;c<m;c++) AtA[r][c]+=Phi[i][r]*Phi[i][c];
      }
    }
    // Add small ridge for stability
    for(let r=0;r<m;r++) AtA[r][r]+=1e-6;
    // Gaussian elimination
    const aug = AtA.map((row,i)=>[...row, Aty[i]]);
    for(let i=0;i<m;i++){
      let maxR=i;
      for(let r=i+1;r<m;r++) if(Math.abs(aug[r][i])>Math.abs(aug[maxR][i])) maxR=r;
      [aug[i],aug[maxR]]=[aug[maxR],aug[i]];
      for(let r=i+1;r<m;r++){
        const f=aug[r][i]/aug[i][i];
        for(let c=i;c<=m;c++) aug[r][c]-=f*aug[i][c];
      }
    }
    const w=Array(m).fill(0);
    for(let i=m-1;i>=0;i--){
      w[i]=aug[i][m];
      for(let j=i+1;j<m;j++) w[i]-=aug[i][j]*w[j];
      w[i]/=aug[i][i];
    }
    return w;
  }

  function predict(w, x) {
    return w.reduce((s,wi,i)=>s+wi*Math.pow(x,i),0);
  }
  function mse(w, X, y){ return X.reduce((s,x,i)=>s+(predict(w,x)-y[i])**2,0)/X.length; }

  function fitUpdate() {
    degree = parseInt(document.getElementById('fit-deg').value);
    document.getElementById('fit-deg-val').textContent = degree;

    const w = fitPoly(X_train, y_train, degree);
    const trainErr = mse(w,X_train,y_train);
    const testErr  = mse(w,X_test,y_test);

    document.getElementById('fit-train-err').textContent = trainErr.toFixed(4);
    document.getElementById('fit-test-err').textContent  = testErr.toFixed(4);

    // Label
    let label='', explain='', color='';
    if (degree <= 2) {
      label='⬇️ Underfitting'; color='rgba(245,158,11,0.2)';
      explain='Model is too simple (high bias). It cannot capture the underlying pattern. Both training and test error are high. Increase degree to allow more complexity.';
    } else if (degree >= 8) {
      label='📈 Overfitting'; color='rgba(239,68,68,0.2)';
      explain='Model is too complex (high variance). It memorises training data including noise. Training error is very low but test error is high. Reduce degree or add regularization.';
    } else {
      label='✅ Good Fit'; color='rgba(16,185,129,0.2)';
      explain='Model captures the trend without overfitting. Both training and test errors are reasonable. This is the sweet spot in the bias-variance tradeoff.';
    }
    const lEl=document.getElementById('fit-label');
    lEl.textContent=label; lEl.style.background=color;
    document.getElementById('fit-explain').textContent=explain;

    // Formula
    const coeffStr = w.slice(0,3).map((c,i)=>`${c.toFixed(2)}x^{${i}}`).join('+')+'...';
    renderKatex(document.getElementById('fit-formula'), `\\hat{y} = ${coeffStr}`);

    drawFitCanvas(w);
    drawCurves();
  }

  function drawFitCanvas(w) {
    const canvas=document.getElementById('fit-canvas');
    const ctx=canvas.getContext('2d');
    canvas.width=canvas.parentElement.clientWidth-48;
    canvas.height=420;
    const W=canvas.width,H=canvas.height;
    const pad=50;
    ctx.clearRect(0,0,W,H);

    function toX(x){ return pad+x*(W-2*pad); }
    function toY(y){ return H/2-y*(H/2-pad)*0.5; }

    // Axes
    ctx.strokeStyle='rgba(255,255,255,0.1)';
    ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(pad,pad); ctx.lineTo(pad,H-pad); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad,H/2); ctx.lineTo(W-pad,H/2); ctx.stroke();

    // True function
    ctx.beginPath();
    for(let i=0;i<=200;i++){
      const x=i/200;
      const y=Math.sin(2*Math.PI*x);
      if(i===0) ctx.moveTo(toX(x),toY(y));
      else ctx.lineTo(toX(x),toY(y));
    }
    ctx.strokeStyle='rgba(255,255,255,0.2)';
    ctx.lineWidth=2;
    ctx.setLineDash([6,4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Fitted curve
    ctx.beginPath();
    for(let i=0;i<=300;i++){
      const x=i/300;
      const y=predict(w,x);
      if(i===0) ctx.moveTo(toX(x),toY(y));
      else ctx.lineTo(toX(x),toY(Math.max(-3,Math.min(3,y))));
    }
    const grade=degree<=2?'rgba(245,158,11,0.9)':degree>=8?'rgba(239,68,68,0.9)':'rgba(16,185,129,0.9)';
    ctx.strokeStyle=grade;
    ctx.lineWidth=2.5;
    ctx.shadowColor=grade;
    ctx.shadowBlur=8;
    ctx.stroke();
    ctx.shadowBlur=0;

    // Training points
    X_train.forEach((x,i)=>{
      ctx.beginPath();
      ctx.arc(toX(x),toY(y_train[i]),4,0,Math.PI*2);
      ctx.fillStyle='rgba(6,182,212,0.8)';
      ctx.fill();
    });

    // Legends
    const items=[
      {color:'rgba(255,255,255,0.3)',dash:true, label:'True function'},
      {color:grade,dash:false, label:`Degree ${degree} fit`},
      {color:'rgba(6,182,212,0.8)',dot:true, label:'Training data'},
    ];
    items.forEach((it,k)=>{
      const lx=W-220, ly=20+k*22;
      if(it.dot){ ctx.beginPath();ctx.arc(lx+8,ly,4,0,Math.PI*2);ctx.fillStyle=it.color;ctx.fill(); }
      else {
        ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(lx+20,ly);
        ctx.strokeStyle=it.color;ctx.lineWidth=2;
        if(it.dash) ctx.setLineDash([4,3]); else ctx.setLineDash([]);
        ctx.stroke();ctx.setLineDash([]);
      }
      ctx.fillStyle='rgba(255,255,255,0.5)';ctx.font='11px Inter';
      ctx.textAlign='left';ctx.fillText(it.label,lx+24,ly+4);
    });
  }

  function drawCurves() {
    const mc=document.getElementById('fit-curves');
    const mctx=mc.getContext('2d');
    mc.width=mc.parentElement.clientWidth-48;
    mctx.clearRect(0,0,mc.width,mc.height);
    const pw=mc.width,ph=mc.height,pad=30,maxD=12;
    const trainErrs=[],testErrs=[];
    for(let d=1;d<=maxD;d++){
      const w2=fitPoly(X_train,y_train,d);
      trainErrs.push(mse(w2,X_train,y_train));
      testErrs.push(mse(w2,X_test,y_test));
    }
    const maxE=Math.max(...testErrs)*1.1;
    function px(d){ return pad+(d-1)/(maxD-1)*(pw-2*pad); }
    function py(e){ return ph-pad-Math.min(1,e/maxE)*(ph-2*pad); }

    // Axes
    mctx.strokeStyle='rgba(255,255,255,0.1)';mctx.lineWidth=1;
    mctx.beginPath();mctx.moveTo(pad,pad);mctx.lineTo(pad,ph-pad);mctx.stroke();
    mctx.beginPath();mctx.moveTo(pad,ph-pad);mctx.lineTo(pw-pad,ph-pad);mctx.stroke();
    mctx.fillStyle='rgba(255,255,255,0.3)';mctx.font='10px JetBrains Mono';
    for(let d=1;d<=maxD;d++){
      mctx.textAlign='center';mctx.fillText(d,px(d),ph-pad+14);
    }
    mctx.save();mctx.translate(12,ph/2);mctx.rotate(-Math.PI/2);
    mctx.textAlign='center';mctx.fillText('Error',0,0);mctx.restore();
    mctx.textAlign='center';mctx.fillText('Degree',pw/2,ph-2);

    // Train curve
    mctx.beginPath();
    trainErrs.forEach((e,i)=>{ if(i===0)mctx.moveTo(px(1),py(e));else mctx.lineTo(px(i+1),py(e)); });
    mctx.strokeStyle='#06B6D4';mctx.lineWidth=2;mctx.stroke();

    // Test curve
    mctx.beginPath();
    testErrs.forEach((e,i)=>{ if(i===0)mctx.moveTo(px(1),py(e));else mctx.lineTo(px(i+1),py(e)); });
    mctx.strokeStyle='#EF4444';mctx.lineWidth=2;mctx.stroke();

    // Current degree marker
    const d=degree;
    mctx.beginPath();mctx.arc(px(d),py(trainErrs[d-1]),5,0,Math.PI*2);
    mctx.fillStyle='#06B6D4';mctx.fill();
    mctx.beginPath();mctx.arc(px(d),py(testErrs[d-1]),5,0,Math.PI*2);
    mctx.fillStyle='#EF4444';mctx.fill();

    // Legend
    mctx.fillStyle='#67E8F9';mctx.font='10px Inter';mctx.textAlign='left';
    mctx.fillText('── Train',pw-90,20);
    mctx.fillStyle='#FCA5A5';mctx.fillText('── Test',pw-90,34);
  }

  window.fitUpdate = fitUpdate;
  window.fitRegen  = function(){
    noise=parseFloat(document.getElementById('fit-noise').value);
    nPoints=parseInt(document.getElementById('fit-n').value);
    document.getElementById('fit-noise-val').textContent=noise.toFixed(2);
    document.getElementById('fit-n-val').textContent=nPoints;
    generateData();
    fitUpdate();
  };

  generateData();
  fitUpdate();
}
