/* ══════════════════════════════════════════
   LOSS FUNCTIONS LAB
   ══════════════════════════════════════════ */
function renderLoss(root) {
  root.innerHTML=`
  <div class="lab-page">
    ${backBtn('Loss Functions', '📉')}
    <div class="tab-bar" style="max-width:500px;margin:0 auto 1.5rem;">
      <button class="tab active" id="lt-mse" onclick="lossTab('mse')">MSE</button>
      <button class="tab" id="lt-ce" onclick="lossTab('ce')">Cross-Entropy</button>
      <button class="tab" id="lt-hinge" onclick="lossTab('hinge')">Hinge</button>
      <button class="tab" id="lt-mae" onclick="lossTab('mae')">MAE</button>
    </div>
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:520px;">
        <canvas id="loss-canvas" style="cursor:crosshair;"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          🖱️ Drag the vertical line (prediction ŷ) to change loss value
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>🎯 True Label y</h4>
          <div class="slider-row">
            <label>y <span class="val" id="loss-y-val">0.70</span></label>
            <input type="range" id="loss-y" min="0.01" max="0.99" step="0.01" value="0.7" oninput="lossUpdate()">
          </div>
        </div>
        <div class="control-card">
          <h4>📐 Formula</h4>
          <div class="formula-box" id="loss-formula"></div>
        </div>
        <div class="output-display">
          <div class="output-label">Loss at ŷ</div>
          <div class="output-val" id="loss-val">—</div>
        </div>
        <div class="output-display" style="border-color:rgba(245,158,11,0.3);">
          <div class="output-label">Gradient ∂L/∂ŷ</div>
          <div class="output-val" id="loss-grad" style="color:var(--amber)">—</div>
        </div>
        <div class="control-card" id="loss-explain-card">
          <h4>💡 Intuition</h4>
          <p id="loss-explain" style="font-size:0.82rem;color:var(--text-secondary);"></p>
        </div>
      </div>
    </div>
  </div>`;

  const canvas=document.getElementById('loss-canvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.parentElement.clientWidth-48;
  canvas.height=430;
  const W=canvas.width,H=canvas.height;
  const pad=60;

  let curTab='mse', yhat=0.3, dragging=false;

  const lossFns={
    mse:{
      fn:(y,yh)=>(y-yh)**2,
      grad:(y,yh)=>-2*(y-yh),
      xrange:[0,1], yrange:[0,1],
      formula:'L=({y}-\\hat{y})^2',
      explain:'Squared error penalises large errors much more than small ones. Symmetric. Standard for regression.',
    },
    ce:{
      fn:(y,yh)=>-(y*Math.log(Math.max(1e-9,yh))+(1-y)*Math.log(Math.max(1e-9,1-yh))),
      grad:(y,yh)=>-(y/yh-(1-y)/(1-yh)),
      xrange:[0.01,0.99], yrange:[0,4],
      formula:'L=-[y\\log\\hat{y}+(1-y)\\log(1-\\hat{y})]',
      explain:'Binary cross-entropy. Penalises confident wrong predictions very heavily. Standard for classification.',
    },
    hinge:{
      fn:(y,yh)=>Math.max(0,1-(2*y-1)*yh),
      grad:(y,yh)=>{ const m=(2*y-1)*yh; return m>=1?0:-(2*y-1); },
      xrange:[-1,1], yrange:[0,3],
      formula:'L=\\max(0,1-y\\hat{y})',
      explain:'Hinge loss used in SVMs. Zero loss if prediction correct and confident. Linear penalty otherwise.',
    },
    mae:{
      fn:(y,yh)=>Math.abs(y-yh),
      grad:(y,yh)=>y>yh?-1:1,
      xrange:[0,1], yrange:[0,1],
      formula:'L=|y-\\hat{y}|',
      explain:'Mean Absolute Error. Treats all errors equally. Robust to outliers compared to MSE.',
    },
  };

  function toX(x,xr){ return pad+(x-xr[0])/(xr[1]-xr[0])*(W-2*pad); }
  function toY(y,yr){ return H-pad-(y-yr[0])/(yr[1]-yr[0])*(H-2*pad); }
  function fromX(cx,xr){ return xr[0]+((cx-pad)/(W-2*pad))*(xr[1]-xr[0]); }

  function draw(){
    ctx.clearRect(0,0,W,H);
    const fn=lossFns[curTab];
    const y=parseFloat(document.getElementById('loss-y').value);
    const xr=fn.xrange, yr=fn.yrange;

    // Axes
    ctx.strokeStyle='rgba(255,255,255,0.12)';ctx.lineWidth=1;
    for(let i=0;i<=4;i++){
      const yv=yr[0]+i/4*(yr[1]-yr[0]);
      ctx.beginPath();ctx.moveTo(pad,toY(yv,yr));ctx.lineTo(W-pad,toY(yv,yr));ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='10px JetBrains Mono';ctx.textAlign='right';
      ctx.fillText(yv.toFixed(1),pad-6,toY(yv,yr)+4);
    }
    for(let i=0;i<=4;i++){
      const xv=xr[0]+i/4*(xr[1]-xr[0]);
      ctx.beginPath();ctx.moveTo(toX(xv,xr),pad);ctx.lineTo(toX(xv,xr),H-pad);ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='10px JetBrains Mono';ctx.textAlign='center';
      ctx.fillText(xv.toFixed(2),toX(xv,xr),H-pad+14);
    }

    // Loss curve
    ctx.beginPath();
    const steps=300;
    for(let i=0;i<=steps;i++){
      const xv=xr[0]+i/steps*(xr[1]-xr[0]);
      const lv=fn.fn(y,xv);
      const cy=toY(Math.max(yr[0],Math.min(yr[1],lv)),yr);
      if(i===0) ctx.moveTo(toX(xv,xr),cy);
      else ctx.lineTo(toX(xv,xr),cy);
    }
    ctx.strokeStyle='#7C3AED';ctx.lineWidth=3;ctx.shadowColor='#7C3AED';ctx.shadowBlur=8;
    ctx.stroke();ctx.shadowBlur=0;

    // Gradient tangent at yhat
    const clampedYhat=Math.max(xr[0],Math.min(xr[1],yhat));
    const lval=fn.fn(y,clampedYhat);
    const grad=fn.grad(y,clampedYhat);
    const cx2=toX(clampedYhat,xr);
    const cy2=toY(Math.max(yr[0],Math.min(yr[1],lval)),yr);

    // Tangent line
    const dx=0.2;
    const tx1=toX(clampedYhat-dx,xr),ty1=toY(Math.min(yr[1],Math.max(yr[0],lval-grad*dx)),yr);
    const tx2=toX(clampedYhat+dx,xr),ty2=toY(Math.min(yr[1],Math.max(yr[0],lval+grad*dx)),yr);
    ctx.beginPath();ctx.moveTo(tx1,ty1);ctx.lineTo(tx2,ty2);
    ctx.strokeStyle='rgba(245,158,11,0.7)';ctx.lineWidth=1.5;ctx.setLineDash([5,3]);ctx.stroke();ctx.setLineDash([]);

    // Vertical marker
    ctx.beginPath();ctx.moveTo(cx2,pad);ctx.lineTo(cx2,H-pad);
    ctx.strokeStyle='rgba(255,255,255,0.4)';ctx.lineWidth=1.5;ctx.stroke();

    // Point
    ctx.beginPath();ctx.arc(cx2,cy2,7,0,Math.PI*2);
    ctx.fillStyle='#06B6D4';ctx.shadowColor='#06B6D4';ctx.shadowBlur=14;ctx.fill();ctx.shadowBlur=0;

    // True label marker
    const yx=toX(y,xr);
    ctx.beginPath();ctx.moveTo(yx,pad);ctx.lineTo(yx,H-pad);
    ctx.strokeStyle='rgba(16,185,129,0.5)';ctx.lineWidth=1.5;ctx.setLineDash([3,3]);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#6EE7B7';ctx.font='11px Inter';ctx.textAlign='center';
    ctx.fillText('y='+y.toFixed(2),yx,pad-4);

    // Labels
    ctx.fillStyle='rgba(255,255,255,0.4)';ctx.font='11px Inter';
    ctx.textAlign='center';ctx.fillText('ŷ (prediction)',W/2,H-pad+28);
    ctx.save();ctx.translate(16,H/2);ctx.rotate(-Math.PI/2);
    ctx.textAlign='center';ctx.fillText('L(ŷ)',0,0);ctx.restore();

    // Update displays
    document.getElementById('loss-y-val').textContent=y.toFixed(2);
    document.getElementById('loss-val').textContent=isFinite(lval)?lval.toFixed(4):'∞';
    document.getElementById('loss-grad').textContent=isFinite(grad)?grad.toFixed(4):'∞';
    renderKatex(document.getElementById('loss-formula'),fn.formula.replace('{y}',y.toFixed(2)));
    document.getElementById('loss-explain').textContent=fn.explain;
  }

  window.lossTab=function(t){
    curTab=t;
    yhat=lossFns[t].xrange[0]+(lossFns[t].xrange[1]-lossFns[t].xrange[0])*0.3;
    Object.keys(lossFns).forEach(k=>{
      document.getElementById('lt-'+k).classList.toggle('active',k===t);
    });
    draw();
  };
  window.lossUpdate=draw;

  // Drag
  canvas.addEventListener('mousedown',e=>{ dragging=true; });
  canvas.addEventListener('mousemove',e=>{
    if(!dragging) return;
    const rect=canvas.getBoundingClientRect();
    const mx=(e.clientX-rect.left)*(W/rect.width);
    const fn=lossFns[curTab];
    yhat=fromX(mx,fn.xrange);
    yhat=Math.max(fn.xrange[0],Math.min(fn.xrange[1],yhat));
    draw();
  });
  canvas.addEventListener('mouseup',()=>dragging=false);
  canvas.addEventListener('mouseleave',()=>dragging=false);

  draw();
}
