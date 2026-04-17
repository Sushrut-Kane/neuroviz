/* ══════════════════════════════════════════
   ACTIVATION FUNCTIONS LAB
   ══════════════════════════════════════════ */
function renderActivation(root) {
  root.innerHTML = `
  <div class="lab-page">
    ${backBtn('Activation Functions', '⚡')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:520px;">
        <canvas id="act-canvas"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          🖱️ <b>Drag the vertical line</b> to move x. Output and derivative shown live.
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>⚡ Select Function</h4>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.4rem;" id="act-buttons"></div>
        </div>
        <div class="control-card">
          <h4>🎚️ Input x</h4>
          <div class="slider-row">
            <label>x <span class="val" id="act-x-val">0.00</span></label>
            <input type="range" id="act-x" min="-5" max="5" step="0.01" value="0" oninput="actUpdate()">
          </div>
        </div>
        <div class="control-card">
          <h4>📐 Formula</h4>
          <div class="formula-box" id="act-formula"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;">
          <div class="output-display">
            <div class="output-label">f(x)</div>
            <div class="output-val" id="act-out">—</div>
          </div>
          <div class="output-display" style="border-color:rgba(245,158,11,0.3);">
            <div class="output-label">f'(x)</div>
            <div class="output-val" id="act-grad" style="color:var(--amber)">—</div>
          </div>
        </div>
        <div class="control-card">
          <h4>📊 All Functions Compared</h4>
          <canvas id="act-mini" width="340" height="160"></canvas>
        </div>
      </div>
    </div>
  </div>`;

  const fns = {
    sigmoid:    { fn: x=>1/(1+Math.exp(-x)),    da: x=>{ const s=1/(1+Math.exp(-x)); return s*(1-s); },   formula: '\\sigma(x)=\\frac{1}{1+e^{-x}}',  color:'#7C3AED' },
    relu:       { fn: x=>Math.max(0,x),          da: x=>x>0?1:0,                                           formula: '\\text{ReLU}(x)=\\max(0,x)',       color:'#06B6D4' },
    tanh:       { fn: x=>Math.tanh(x),           da: x=>1-Math.tanh(x)**2,                                 formula: '\\tanh(x)',                        color:'#10B981' },
    leaky_relu: { fn: x=>x>0?x:0.01*x,          da: x=>x>0?1:0.01,                                        formula: '\\text{LReLU}(x)=\\max(0.01x,x)',  color:'#F59E0B' },
    elu:        { fn: x=>x>0?x:(Math.exp(x)-1), da: x=>x>0?1:Math.exp(x),                                 formula: '\\text{ELU}(x)=x\\geq0? x: e^x-1', color:'#EF4444' },
    swish:      { fn: x=>x/(1+Math.exp(-x)),     da: x=>{ const s=1/(1+Math.exp(-x)); return s+x*s*(1-s);},formula: '\\text{Swish}(x)=x\\sigma(x)',     color:'#EC4899' },
    gelu:       { fn: x=>0.5*x*(1+Math.tanh(Math.sqrt(2/Math.PI)*(x+0.044715*x**3))),
                  da: x=>{ const t=Math.tanh(Math.sqrt(2/Math.PI)*(x+0.044715*x**3));
                            return 0.5*(1+t)+0.5*x*(1-t**2)*Math.sqrt(2/Math.PI)*(1+3*0.044715*x**2); },
                  formula: '\\text{GELU}(x)', color:'#6366F1' },
    step:       { fn: x=>x>=0?1:0,               da: x=>0,                                                 formula: '\\text{Step}(x)',                  color:'#94A3B8' },
  };

  let curFn = 'sigmoid';
  let dragging = false;

  // Build buttons
  document.getElementById('act-buttons').innerHTML = Object.keys(fns).map(k=>`
    <button class="btn btn-ghost btn-sm" id="actbtn-${k}" onclick="actSelect('${k}')"
      style="${k===curFn?'border-color:var(--purple);color:var(--purple);':''}">${k}</button>`).join('');

  const canvas = document.getElementById('act-canvas');
  const ctx    = canvas.getContext('2d');
  canvas.width  = canvas.parentElement.clientWidth - 48;
  canvas.height = 440;
  const W = canvas.width, H = canvas.height;

  // Plot range
  const xMin=-5, xMax=5;
  const yMin=-2, yMax=2;
  const pad=60;

  function toCanvasX(x){ return pad + (x-xMin)/(xMax-xMin)*(W-pad*2); }
  function toCanvasY(y){ return H-pad - (y-yMin)/(yMax-yMin)*(H-pad*2); }
  function fromCanvasX(cx){ return xMin+(cx-pad)/(W-pad*2)*(xMax-xMin); }

  function drawAxes() {
    ctx.strokeStyle='rgba(255,255,255,0.1)';
    ctx.lineWidth=1;
    // Grid
    for(let x=xMin;x<=xMax;x++){
      ctx.beginPath();
      ctx.moveTo(toCanvasX(x),pad);
      ctx.lineTo(toCanvasX(x),H-pad);
      ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,0.3)';
      ctx.font='10px JetBrains Mono';
      ctx.textAlign='center';
      ctx.fillText(x,toCanvasX(x),H-pad+14);
    }
    for(let y=yMin;y<=yMax;y+=0.5){
      ctx.beginPath();
      ctx.moveTo(pad,toCanvasY(y));
      ctx.lineTo(W-pad,toCanvasY(y));
      ctx.stroke();
      if(Math.abs(y%1)<0.01){
        ctx.fillStyle='rgba(255,255,255,0.3)';
        ctx.font='10px JetBrains Mono';
        ctx.textAlign='right';
        ctx.fillText(y,pad-6,toCanvasY(y)+4);
      }
    }
    // Axes
    ctx.strokeStyle='rgba(255,255,255,0.3)';
    ctx.lineWidth=1.5;
    ctx.beginPath();
    ctx.moveTo(pad,toCanvasY(0));
    ctx.lineTo(W-pad,toCanvasY(0));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(toCanvasX(0),pad);
    ctx.lineTo(toCanvasX(0),H-pad);
    ctx.stroke();
  }

  function actDraw() {
    ctx.clearRect(0,0,W,H);
    drawAxes();
    const fn = fns[curFn];
    const x_val = parseFloat(document.getElementById('act-x').value);

    // Draw function curve
    ctx.beginPath();
    for(let px=pad;px<W-pad;px++){
      const x = fromCanvasX(px);
      const y = fn.fn(x);
      const cy= toCanvasY(Math.max(yMin, Math.min(yMax, y)));
      if(px===pad) ctx.moveTo(px,cy); else ctx.lineTo(px,cy);
    }
    ctx.strokeStyle = fn.color;
    ctx.lineWidth = 3;
    ctx.shadowColor = fn.color;
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur=0;

    // Draw derivative
    ctx.beginPath();
    for(let px=pad;px<W-pad;px++){
      const x = fromCanvasX(px);
      const d = fn.da(x);
      const cy= toCanvasY(Math.max(yMin, Math.min(yMax, d)));
      if(px===pad) ctx.moveTo(px,cy); else ctx.lineTo(px,cy);
    }
    ctx.strokeStyle = 'rgba(245,158,11,0.6)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6,4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Vertical marker
    const cx = toCanvasX(x_val);
    ctx.beginPath();
    ctx.moveTo(cx, pad);
    ctx.lineTo(cx, H-pad);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Output dot
    const y_val = fn.fn(x_val);
    const cy_val = toCanvasY(Math.max(yMin, Math.min(yMax, y_val)));
    ctx.beginPath();
    ctx.arc(cx, cy_val, 7, 0, Math.PI*2);
    ctx.fillStyle = fn.color;
    ctx.shadowColor = fn.color;
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.shadowBlur=0;

    // Derivative dot
    const d_val = fn.da(x_val);
    const cd_val= toCanvasY(Math.max(yMin, Math.min(yMax, d_val)));
    ctx.beginPath();
    ctx.arc(cx, cd_val, 5, 0, Math.PI*2);
    ctx.fillStyle = '#F59E0B';
    ctx.shadowColor = '#F59E0B';
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur=0;

    // Legend
    ctx.fillStyle = fn.color;
    ctx.font='11px Inter';
    ctx.textAlign='left';
    ctx.fillText('── f(x)', 70, 20);
    ctx.fillStyle='#F59E0B';
    ctx.fillText('--- f′(x)', 140, 20);
  }

  function actUpdate() {
    const x   = parseFloat(document.getElementById('act-x').value);
    const fn  = fns[curFn];
    const y   = fn.fn(x);
    const dy  = fn.da(x);
    document.getElementById('act-x-val').textContent  = x.toFixed(2);
    document.getElementById('act-out').textContent    = y.toFixed(4);
    document.getElementById('act-grad').textContent   = dy.toFixed(4);
    renderKatex(document.getElementById('act-formula'), fn.formula);
    actDraw();
    drawMini();
  }

  function drawMini() {
    const mc  = document.getElementById('act-mini');
    const mctx= mc.getContext('2d');
    mctx.clearRect(0,0,mc.width,mc.height);
    Object.entries(fns).forEach(([key,fn])=>{
      mctx.beginPath();
      for(let px=0;px<mc.width;px++){
        const x = -5 + px/mc.width*10;
        const y = fn.fn(x);
        const cy= mc.height/2 - y*mc.height/4;
        if(px===0) mctx.moveTo(px,cy); else mctx.lineTo(px,Math.max(0,Math.min(mc.height,cy)));
      }
      mctx.strokeStyle = key===curFn ? fn.color : fn.color+'55';
      mctx.lineWidth   = key===curFn ? 2.5 : 1;
      mctx.stroke();
    });
    // Zero line
    mctx.beginPath();
    mctx.moveTo(0,mc.height/2);
    mctx.lineTo(mc.width,mc.height/2);
    mctx.strokeStyle='rgba(255,255,255,0.1)';
    mctx.lineWidth=1;
    mctx.stroke();
  }

  window.actSelect = function(k) {
    curFn = k;
    document.querySelectorAll('[id^=actbtn-]').forEach(b=>{
      b.style.borderColor='';b.style.color='';
    });
    const btn=document.getElementById('actbtn-'+k);
    btn.style.borderColor=fns[k].color;
    btn.style.color=fns[k].color;
    actUpdate();
  };

  window.actUpdate = actUpdate;

  // Drag on canvas
  canvas.addEventListener('mousedown', e => {
    const rect=canvas.getBoundingClientRect();
    dragging=true;
    const mx=(e.clientX-rect.left)*(W/rect.width);
    const x=fromCanvasX(mx);
    document.getElementById('act-x').value=Math.max(-5,Math.min(5,x));
    actUpdate();
  });
  canvas.addEventListener('mousemove', e => {
    if(!dragging)return;
    const rect=canvas.getBoundingClientRect();
    const mx=(e.clientX-rect.left)*(W/rect.width);
    const x=fromCanvasX(mx);
    document.getElementById('act-x').value=Math.max(-5,Math.min(5,x));
    actUpdate();
  });
  canvas.addEventListener('mouseup',  ()=>{ dragging=false; });
  canvas.addEventListener('mouseleave',()=>{ dragging=false; });

  actUpdate();
}
