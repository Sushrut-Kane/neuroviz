/* ══════════════════════════════════════════
   OPTIMIZER LAB — Loss Landscape Racing
   ══════════════════════════════════════════ */
function renderOptimizer(root) {
  let lr   = 0.08;
  let animId = null;
  let running = false;

  root.innerHTML = `
  <div class="lab-page">
    ${backBtn('Optimizers — Loss Landscape', '🏁')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:540px;">
        <canvas id="opt-canvas"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          Watch SGD, Adam, and RMSProp navigate the loss surface with different strategies
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>📊 Legend</h4>
          <div style="display:flex;flex-direction:column;gap:0.5rem;">
            <div style="display:flex;align-items:center;gap:0.75rem;">
              <div style="width:20px;height:4px;background:#7C3AED;border-radius:2px;"></div>
              <span style="font-size:0.85rem;">SGD</span>
            </div>
            <div style="display:flex;align-items:center;gap:0.75rem;">
              <div style="width:20px;height:4px;background:#06B6D4;border-radius:2px;"></div>
              <span style="font-size:0.85rem;">Adam</span>
            </div>
            <div style="display:flex;align-items:center;gap:0.75rem;">
              <div style="width:20px;height:4px;background:#F59E0B;border-radius:2px;"></div>
              <span style="font-size:0.85rem;">RMSProp</span>
            </div>
          </div>
        </div>
        <div class="control-card">
          <h4>🎚️ Learning Rate</h4>
          <div class="slider-row">
            <label>η <span class="val" id="opt-lr-val">0.08</span></label>
            <input type="range" id="opt-lr" min="0.005" max="0.3" step="0.005" value="0.08"
              oninput="optSetLR(this.value)">
          </div>
        </div>
        <div class="control-card">
          <h4>🌍 Landscape</h4>
          <select id="opt-landscape" onchange="optRestart()">
            <option value="bowl">Convex Bowl</option>
            <option value="rosenbrock">Rosenbrock (Banana)</option>
            <option value="saddle">Saddle Point</option>
            <option value="noisy">Noisy / Local Minima</option>
          </select>
        </div>
        <div class="control-card">
          <button class="btn btn-primary" style="width:100%;" onclick="optStart()">▶ Start Race</button>
          <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;" onclick="optRestart()">↺ Restart</button>
        </div>
        <div class="control-card" id="opt-loss-display">
          <h4>📉 Current Loss</h4>
          <div style="font-family:var(--font-mono);font-size:0.8rem;line-height:2;">
            <span style="color:#A78BFA">SGD:  </span><span id="opt-sgd-l">—</span><br>
            <span style="color:#67E8F9">Adam: </span><span id="opt-adam-l">—</span><br>
            <span style="color:#FCD34D">RMS:  </span><span id="opt-rms-l">—</span>
          </div>
        </div>
        <div class="control-card">
          <h4>📐 Update Rules</h4>
          <div class="formula-box" id="opt-formula" style="font-size:0.7rem;"></div>
        </div>
      </div>
    </div>
  </div>`;

  const canvas = document.getElementById('opt-canvas');
  const ctx    = canvas.getContext('2d');
  canvas.width  = canvas.parentElement.clientWidth - 48;
  canvas.height = 460;
  const W = canvas.width, H = canvas.height;

  // Landscape functions
  const landscapes = {
    bowl:        (x,y) => x*x + y*y,
    rosenbrock:  (x,y) => 100*(y-x*x)**2 + (1-x)**2,
    saddle:      (x,y) => x*x - y*y,
    noisy:       (x,y) => x*x + y*y + 3*Math.sin(3*x) + 3*Math.cos(3*y),
  };

  const xRange=[-3,3], yRange=[-3,3];
  function toCanvasX(x){ return (x-xRange[0])/(xRange[1]-xRange[0])*W; }
  function toCanvasY(y){ return (1-(y-yRange[0])/(yRange[1]-yRange[0]))*H; }
  function fromCanvasX(cx){ return xRange[0]+cx/W*(xRange[1]-xRange[0]); }
  function fromCanvasY(cy){ return yRange[1]-cy/H*(yRange[1]-yRange[0]); }

  // Gradient numerical
  function grad(fn, x, y, eps=1e-4) {
    return {
      dx: (fn(x+eps,y)-fn(x-eps,y))/(2*eps),
      dy: (fn(x,y+eps)-fn(x,y-eps))/(2*eps),
    };
  }

  // Optimiser states
  let optimisers;
  function initOpts() {
    const sx=-2.5, sy=-2.5;
    optimisers = {
      sgd:  { x:sx, y:sy, color:'#7C3AED', trails:[], name:'SGD' },
      adam: { x:sx, y:sy, color:'#06B6D4', trails:[], name:'Adam',
              m:{x:0,y:0}, v:{x:0,y:0}, t:0, b1:0.9, b2:0.999, eps:1e-8 },
      rms:  { x:sx, y:sy, color:'#F59E0B', trails:[], name:'RMSProp',
              v:{x:0,y:0}, rho:0.9, eps:1e-8 },
    };
  }
  initOpts();

  // Contour drawing
  function drawContours() {
    const landscape = document.getElementById('opt-landscape').value;
    const fn = landscapes[landscape];
    const steps = 40;
    const vals  = [];
    for(let r=0;r<steps;r++){
      for(let c=0;c<steps;c++){
        const x=xRange[0]+(c+0.5)/steps*(xRange[1]-xRange[0]);
        const y=yRange[0]+(r+0.5)/steps*(yRange[1]-yRange[0]);
        vals.push(fn(x,y));
      }
    }
    const vmin=Math.min(...vals), vmax=Math.max(...vals);
    const cellW=W/steps, cellH=H/steps;
    for(let r=0;r<steps;r++){
      for(let c=0;c<steps;c++){
        const v=vals[r*steps+c];
        const t=(v-vmin)/(vmax-vmin);
        // Dark blue for low, purple for mid, cyan for high
        const r_=Math.round(5+(t*50));
        const g_=Math.round(8+(t*50));
        const b_=Math.round(22+t*80);
        ctx.fillStyle=`rgb(${r_+t*40|0},${g_|0},${b_+t*60|0})`;
        ctx.fillRect(c*cellW, r*cellH, cellW+1, cellH+1);
      }
    }
    // Contour lines
    const levels=8;
    for(let l=0;l<levels;l++){
      const threshold=vmin+(l+1)/(levels+1)*(vmax-vmin);
      ctx.beginPath();
      for(let r=0;r<steps;r++){
        for(let c=0;c<steps;c++){
          const v=vals[r*steps+c];
          if(Math.abs(v-threshold)<(vmax-vmin)/levels*0.5){
            const x=xRange[0]+(c+0.5)/steps*(xRange[1]-xRange[0]);
            const y=yRange[0]+(r+0.5)/steps*(yRange[1]-yRange[0]);
            ctx.arc(toCanvasX(x),toCanvasY(y),0.7,0,Math.PI*2);
          }
        }
      }
      ctx.fillStyle='rgba(255,255,255,0.08)';
      ctx.fill();
    }
  }

  function drawOptimisers() {
    Object.values(optimisers).forEach(opt=>{
      // Trail
      if(opt.trails.length>1){
        ctx.beginPath();
        opt.trails.forEach((p,i)=>{
          if(i===0) ctx.moveTo(toCanvasX(p.x),toCanvasY(p.y));
          else ctx.lineTo(toCanvasX(p.x),toCanvasY(p.y));
        });
        ctx.strokeStyle=opt.color;
        ctx.lineWidth=2;
        ctx.globalAlpha=0.7;
        ctx.stroke();
        ctx.globalAlpha=1;
      }
      // Ball
      ctx.beginPath();
      ctx.arc(toCanvasX(opt.x),toCanvasY(opt.y),8,0,Math.PI*2);
      ctx.fillStyle=opt.color;
      ctx.shadowColor=opt.color;
      ctx.shadowBlur=16;
      ctx.fill();
      ctx.shadowBlur=0;
      // Label
      ctx.fillStyle='#fff';
      ctx.font='bold 10px Inter';
      ctx.textAlign='center';
      ctx.fillText(opt.name,toCanvasX(opt.x),toCanvasY(opt.y)-12);
    });
  }

  function stepOptimisers() {
    const landscape=document.getElementById('opt-landscape').value;
    const fn=landscapes[landscape];
    const opt_=optimisers;

    // SGD
    {
      const g=grad(fn,opt_.sgd.x,opt_.sgd.y);
      opt_.sgd.trails.push({x:opt_.sgd.x,y:opt_.sgd.y});
      if(opt_.sgd.trails.length>80) opt_.sgd.trails.shift();
      opt_.sgd.x -= lr*g.dx;
      opt_.sgd.y -= lr*g.dy;
      opt_.sgd.x=Math.max(xRange[0],Math.min(xRange[1],opt_.sgd.x));
      opt_.sgd.y=Math.max(yRange[0],Math.min(yRange[1],opt_.sgd.y));
    }
    // Adam
    {
      const a=opt_.adam;
      const g=grad(fn,a.x,a.y);
      a.t++;
      a.m.x=a.b1*a.m.x+(1-a.b1)*g.dx;
      a.m.y=a.b1*a.m.y+(1-a.b1)*g.dy;
      a.v.x=a.b2*a.v.x+(1-a.b2)*g.dx**2;
      a.v.y=a.b2*a.v.y+(1-a.b2)*g.dy**2;
      const mh={x:a.m.x/(1-a.b1**a.t),y:a.m.y/(1-a.b1**a.t)};
      const vh={x:a.v.x/(1-a.b2**a.t),y:a.v.y/(1-a.b2**a.t)};
      a.trails.push({x:a.x,y:a.y});
      if(a.trails.length>80) a.trails.shift();
      a.x -= lr*mh.x/(Math.sqrt(vh.x)+a.eps);
      a.y -= lr*mh.y/(Math.sqrt(vh.y)+a.eps);
      a.x=Math.max(xRange[0],Math.min(xRange[1],a.x));
      a.y=Math.max(yRange[0],Math.min(yRange[1],a.y));
    }
    // RMSProp
    {
      const r=opt_.rms;
      const g=grad(fn,r.x,r.y);
      r.v.x=r.rho*r.v.x+(1-r.rho)*g.dx**2;
      r.v.y=r.rho*r.v.y+(1-r.rho)*g.dy**2;
      r.trails.push({x:r.x,y:r.y});
      if(r.trails.length>80) r.trails.shift();
      r.x -= lr*g.dx/(Math.sqrt(r.v.x)+r.eps);
      r.y -= lr*g.dy/(Math.sqrt(r.v.y)+r.eps);
      r.x=Math.max(xRange[0],Math.min(xRange[1],r.x));
      r.y=Math.max(yRange[0],Math.min(yRange[1],r.y));
    }

    // Update loss display
    document.getElementById('opt-sgd-l').textContent = fn(opt_.sgd.x,opt_.sgd.y).toFixed(4);
    document.getElementById('opt-adam-l').textContent= fn(opt_.adam.x,opt_.adam.y).toFixed(4);
    document.getElementById('opt-rms-l').textContent = fn(opt_.rms.x,opt_.rms.y).toFixed(4);
  }

  function loop() {
    ctx.clearRect(0,0,W,H);
    drawContours();
    stepOptimisers();
    drawOptimisers();
    if(running) animId=requestAnimationFrame(loop);
  }

  window.optStart   = function(){ running=true; loop(); };
  window.optRestart = function(){ running=false; cancelAnimationFrame(animId); initOpts(); ctx.clearRect(0,0,W,H); drawContours(); drawOptimisers(); };
  window.optSetLR   = function(v){ lr=parseFloat(v); document.getElementById('opt-lr-val').textContent=parseFloat(v).toFixed(3); };

  renderKatex(document.getElementById('opt-formula'),
    'w \\leftarrow w - \\eta \\cdot \\hat{m}/( \\sqrt{\\hat{v}}+\\epsilon)');

  window.__labCleanup = function(){ running=false; cancelAnimationFrame(animId); };

  ctx.clearRect(0,0,W,H);
  drawContours();
  drawOptimisers();
}
