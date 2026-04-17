/* ══════════════════════════════════════════
   SVM LAB — Interactive Decision Boundary
   ══════════════════════════════════════════ */
function renderSVM(root) {
  let points = [];
  let dragging = null;
  let kernel = 'linear';

  // Default points
  for(let i=0;i<8;i++) points.push({x:0.2+Math.random()*0.25,y:0.3+Math.random()*0.4,cls:0});
  for(let i=0;i<8;i++) points.push({x:0.55+Math.random()*0.25,y:0.3+Math.random()*0.4,cls:1});

  root.innerHTML = `
  <div class="lab-page">
    ${backBtn('SVM — Support Vector Machine', '🔀')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:520px;">
        <canvas id="svm-canvas" style="cursor:crosshair;"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          🖱️ <b>Left-click</b> to add blue points, <b>Right-click</b> for red. Drag existing points.
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>🔧 Kernel</h4>
          <select id="svm-kernel" onchange="svmSetKernel(this.value)">
            <option value="linear">Linear</option>
            <option value="rbf">RBF (Gaussian)</option>
          </select>
        </div>
        <div class="control-card">
          <h4>🧹 Controls</h4>
          <button class="btn btn-ghost btn-sm" onclick="svmClear()">Clear Points</button>
          <button class="btn btn-ghost btn-sm" style="margin-left:0.4rem;" onclick="svmAddRandom()">+ Random</button>
        </div>
        <div class="control-card">
          <h4>📐 Formula</h4>
          <div class="formula-box" id="svm-formula"></div>
        </div>
        <div class="control-card">
          <h4>⚖️ Margin Width</h4>
          <div class="output-val" id="svm-margin" style="font-size:1.5rem;font-family:var(--font-mono);color:var(--green);">—</div>
        </div>
        <div class="control-card">
          <h4>Support Vectors: <span id="svm-sv-count" style="color:var(--amber);">—</span></h4>
          <p style="font-size:0.8rem;">Points closest to the decision boundary that define it.</p>
        </div>
      </div>
    </div>
  </div>`;

  const canvas = document.getElementById('svm-canvas');
  const ctx    = canvas.getContext('2d');
  canvas.width  = canvas.parentElement.clientWidth-48;
  canvas.height = 460;
  const W=canvas.width, H=canvas.height;
  const pad=30;

  function ptX(x){ return pad+x*(W-2*pad); }
  function ptY(y){ return H-pad-y*(H-2*pad); }
  function fromX(cx){ return (cx-pad)/(W-2*pad); }
  function fromY(cy){ return (H-pad-cy)/(H-2*pad); }

  // Simple linear SVM approximation — find separating hyperplane w·x+b=0
  function computeLinearSVM() {
    const cls0 = points.filter(p=>p.cls===0);
    const cls1 = points.filter(p=>p.cls===1);
    if (cls0.length===0||cls1.length===0) return null;

    // Centroid-based approximation
    const c0 = {x:cls0.reduce((s,p)=>s+p.x,0)/cls0.length, y:cls0.reduce((s,p)=>s+p.y,0)/cls0.length};
    const c1 = {x:cls1.reduce((s,p)=>s+p.x,0)/cls1.length, y:cls1.reduce((s,p)=>s+p.y,0)/cls1.length};

    const mid = {x:(c0.x+c1.x)/2, y:(c0.y+c1.y)/2};
    let wVec  = {x:c1.x-c0.x, y:c1.y-c0.y};
    const len = Math.sqrt(wVec.x**2+wVec.y**2);
    if(len<1e-6) return null;
    wVec = {x:wVec.x/len, y:wVec.y/len};
    const b = -(wVec.x*mid.x + wVec.y*mid.y);

    // Margin = min |w·x+b| over all points * 2
    const dists = points.map(p=>Math.abs(wVec.x*p.x+wVec.y*p.y+b));
    const margin = Math.min(...dists)*2;
    const svCount = points.filter(p=>Math.abs(wVec.x*p.x+wVec.y*p.y+b)<margin/2+.05).length;

    return {w:wVec, b, margin, svCount};
  }

  function drawDecisionBackground(svm_) {
    if(!svm_) return;
    const id=ctx.createImageData(W,H);
    for(let cy=0;cy<H;cy+=2){
      for(let cx=0;cx<W;cx+=2){
        const x=fromX(cx), y=fromY(cy);
        const val=svm_.w.x*x+svm_.w.y*y+svm_.b;
        const r=val>0?[6,182,212]:[239,68,68];
        const alpha=Math.min(50,Math.abs(val)*80);
        for(let dy=0;dy<2;dy++){
          for(let dx=0;dx<2;dx++){
            const idx=4*((cy+dy)*W+(cx+dx));
            id.data[idx]=r[0];id.data[idx+1]=r[1];id.data[idx+2]=r[2];id.data[idx+3]=alpha;
          }
        }
      }
    }
    ctx.putImageData(id,0,0);
  }

  function draw() {
    ctx.clearRect(0,0,W,H);
    const svm_=kernel==='linear'?computeLinearSVM():null;

    // Background shading
    if(svm_) drawDecisionBackground(svm_);

    // Decision boundary
    if (svm_) {
      // w·x+b=0 → w.x*x+w.y*y+b=0 → y=(-w.x*x-b)/w.y
      const xs=[0,1];
      const ys=xs.map(x=>svm_.w.y!==0?(-svm_.w.x*x-svm_.b)/svm_.w.y:0.5);
      ctx.beginPath();
      ctx.moveTo(ptX(xs[0]),ptY(ys[0]));
      ctx.lineTo(ptX(xs[1]),ptY(ys[1]));
      ctx.strokeStyle='rgba(255,255,255,0.9)';
      ctx.lineWidth=2.5;
      ctx.stroke();

      // Margin lines
      const mh=svm_.margin/2;
      [-mh,mh].forEach(offset=>{
        const b2=svm_.b-offset;
        const ys2=xs.map(x=>svm_.w.y!==0?(-svm_.w.x*x-b2)/svm_.w.y:0.5);
        ctx.beginPath();
        ctx.moveTo(ptX(xs[0]),ptY(ys2[0]));
        ctx.lineTo(ptX(xs[1]),ptY(ys2[1]));
        ctx.strokeStyle='rgba(255,255,255,0.3)';
        ctx.lineWidth=1.5;
        ctx.setLineDash([6,4]);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      document.getElementById('svm-margin').textContent=(svm_.margin*100).toFixed(1)+'%';
      document.getElementById('svm-sv-count').textContent=svm_.svCount;
      renderKatex(document.getElementById('svm-formula'),
        `\\mathbf{w}\\cdot\\mathbf{x}+b=0,\\ \\text{margin}=${(svm_.margin*100).toFixed(1)}\\%`);
    }

    // Draw points
    points.forEach((p,i)=>{
      const isSV=svm_&&Math.abs(svm_.w.x*p.x+svm_.w.y*p.y+svm_.b)<svm_.margin/2+.08;
      if(isSV){
        ctx.beginPath();ctx.arc(ptX(p.x),ptY(p.y),14,0,Math.PI*2);
        ctx.strokeStyle='rgba(245,158,11,0.8)';ctx.lineWidth=2;ctx.stroke();
      }
      ctx.beginPath();ctx.arc(ptX(p.x),ptY(p.y),8,0,Math.PI*2);
      ctx.fillStyle=p.cls===0?'rgba(6,182,212,0.9)':'rgba(239,68,68,0.9)';
      ctx.shadowColor=p.cls===0?'#06B6D4':'#EF4444';ctx.shadowBlur=10;
      ctx.fill();ctx.shadowBlur=0;
    });

    // Label
    if(kernel==='rbf'){
      ctx.fillStyle='rgba(245,158,11,0.7)';
      ctx.font='13px Inter';ctx.textAlign='center';
      ctx.fillText('RBF kernel — boundary estimated by nearest-centroid', W/2, 20);
    }
  }

  // Events
  canvas.addEventListener('mousedown', e=>{
    e.preventDefault();
    const rect=canvas.getBoundingClientRect();
    const mx=(e.clientX-rect.left)*(W/rect.width);
    const my=(e.clientY-rect.top)*(canvas.height/rect.height);
    // Check if near existing point
    for(let i=0;i<points.length;i++){
      if(Math.hypot(ptX(points[i].x)-mx,ptY(points[i].y)-my)<14){
        dragging=i; return;
      }
    }
    // Add new
    const x=fromX(mx),y=fromY(my);
    if(x<0||x>1||y<0||y>1) return;
    points.push({x,y,cls:e.button===2?1:0});
    draw();
  });
  canvas.addEventListener('mousemove',e=>{
    if(dragging===null)return;
    const rect=canvas.getBoundingClientRect();
    const mx=(e.clientX-rect.left)*(W/rect.width);
    const my=(e.clientY-rect.top)*(canvas.height/rect.height);
    points[dragging].x=Math.max(0,Math.min(1,fromX(mx)));
    points[dragging].y=Math.max(0,Math.min(1,fromY(my)));
    draw();
  });
  canvas.addEventListener('mouseup',()=>{ dragging=null; });
  canvas.addEventListener('contextmenu',e=>e.preventDefault());

  window.svmSetKernel=function(k){ kernel=k; draw(); };
  window.svmClear=function(){ points=[]; draw(); };
  window.svmAddRandom=function(){
    for(let i=0;i<3;i++) points.push({x:0.1+Math.random()*0.35,y:0.2+Math.random()*0.6,cls:0});
    for(let i=0;i<3;i++) points.push({x:0.55+Math.random()*0.35,y:0.2+Math.random()*0.6,cls:1});
    draw();
  };

  renderKatex(document.getElementById('svm-formula'),
    `\\max_{\\mathbf{w},b}\\frac{2}{\\|\\mathbf{w}\\|}\\text{ s.t. }y_i(\\mathbf{w}\\cdot\\mathbf{x}_i+b)\\geq 1`);
  draw();
}
