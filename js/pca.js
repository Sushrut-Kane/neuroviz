/* ══════════════════════════════════════════
   PCA LAB — Dimensionality Reduction
   ══════════════════════════════════════════ */
function renderPCA(root) {
  let points=[], dragging=null, angle=Math.PI/6;
  // Generate initial blob
  for(let i=0;i<40;i++){
    const t=Math.random()*Math.PI*2,r=Math.random()*0.3;
    points.push({
      x:0.5+Math.cos(t)*r*2+Math.random()*0.05,
      y:0.5+Math.sin(t)*r*0.6+Math.random()*0.05
    });
  }

  root.innerHTML=`
  <div class="lab-page">
    ${backBtn('PCA — Principal Component Analysis', '📐')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:520px;">
        <canvas id="pca-canvas" style="cursor:crosshair;"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          🖱️ Click to add points. Drag the <b style="color:var(--amber)">PC1 arrow</b> to rotate components.
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>🔄 PC1 Angle</h4>
          <div class="slider-row">
            <label>θ <span class="val" id="pca-angle-val">30°</span></label>
            <input type="range" id="pca-angle" min="-90" max="90" step="1" value="30" oninput="pcaSetAngle(this.value)">
          </div>
        </div>
        <div class="control-card">
          <button class="btn btn-primary" style="width:100%;" onclick="pcaCompute()">🔍 Auto-Compute PCA</button>
          <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;" onclick="pcaClear()">🗑️ Clear</button>
          <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;" onclick="pcaRandomBlob()">🎲 New Blob</button>
        </div>
        <div class="control-card">
          <h4>📐 Formula</h4>
          <div class="formula-box" id="pca-formula"></div>
        </div>
        <div class="control-card">
          <h4>📊 Explained Variance</h4>
          <div style="font-family:var(--font-mono);font-size:0.85rem;line-height:2;">
            PC1: <span id="pca-ev1" style="color:var(--amber);">—</span><br>
            PC2: <span id="pca-ev2" style="color:var(--purple-light,#A78BFA);">—</span>
          </div>
          <canvas id="pca-pie" width="200" height="80"></canvas>
        </div>
        <div class="control-card">
          <h4>💡 Key Insight</h4>
          <p style="font-size:0.82rem;">PCA finds directions of <b style="color:var(--cyan)">maximum variance</b>. Project data onto PC1 to reduce from 2D→1D while keeping most information.</p>
        </div>
      </div>
    </div>
  </div>`;

  const canvas=document.getElementById('pca-canvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.parentElement.clientWidth-48;
  canvas.height=440;
  const W=canvas.width,H=canvas.height;
  const pad=40;

  function ptX(x){return pad+x*(W-2*pad);}
  function ptY(y){return H-pad-y*(H-2*pad);}
  function fromX(cx){return(cx-pad)/(W-2*pad);}
  function fromY(cy){return(H-pad-cy)/(H-2*pad);}

  function getCentroid(){
    const mx=points.reduce((s,p)=>s+p.x,0)/points.length;
    const my=points.reduce((s,p)=>s+p.y,0)/points.length;
    return{x:mx,y:my};
  }

  function covariance(){
    const c=getCentroid();
    let sxx=0,sxy=0,syy=0;
    points.forEach(p=>{
      sxx+=(p.x-c.x)**2;
      sxy+=(p.x-c.x)*(p.y-c.y);
      syy+=(p.y-c.y)**2;
    });
    return{sxx:sxx/points.length,sxy:sxy/points.length,syy:syy/points.length};
  }

  function eigendecomp(cov){
    // 2x2 eigen: trace/2 ± sqrt((trace/2)^2 - det)
    const tr=(cov.sxx+cov.syy)/2;
    const det=cov.sxx*cov.syy-cov.sxy**2;
    const disc=Math.sqrt(Math.max(0,tr*tr-det));
    const l1=tr+disc,l2=tr-disc;
    // PC1 direction
    const v1={x:cov.sxy,y:l1-cov.sxx};
    const len=Math.sqrt(v1.x**2+v1.y**2)||1;
    return{l1,l2,v1:{x:v1.x/len,y:v1.y/len}};
  }

  function drawPCA(){
    ctx.clearRect(0,0,W,H);

    if(points.length<2){
      ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='16px Inter';ctx.textAlign='center';
      ctx.fillText('Click to add at least 3 data points',W/2,H/2);
      return;
    }

    const c=getCentroid();
    const th=angle;
    const pc1={x:Math.cos(th),y:Math.sin(th)};
    const pc2={x:-Math.sin(th),y:Math.cos(th)};

    // Project points onto PC1
    const projections=points.map(p=>{
      const dx=p.x-c.x,dy=p.y-c.y;
      const t=dx*pc1.x+dy*pc1.y;
      return{x:c.x+t*pc1.x,y:c.y+t*pc1.y,t};
    });

    // Background grid
    ctx.strokeStyle='rgba(255,255,255,0.04)';ctx.lineWidth=1;
    for(let i=0;i<=10;i++){
      ctx.beginPath();ctx.moveTo(pad+i*(W-2*pad)/10,pad);ctx.lineTo(pad+i*(W-2*pad)/10,H-pad);ctx.stroke();
      ctx.beginPath();ctx.moveTo(pad,pad+i*(H-2*pad)/10);ctx.lineTo(W-pad,pad+i*(H-2*pad)/10);ctx.stroke();
    }

    // Projection lines (data → PC1)
    projections.forEach((proj,i)=>{
      ctx.beginPath();
      ctx.moveTo(ptX(points[i].x),ptY(points[i].y));
      ctx.lineTo(ptX(proj.x),ptY(proj.y));
      ctx.strokeStyle='rgba(6,182,212,0.2)';ctx.lineWidth=1;ctx.stroke();
    });

    // PC1 and PC2 axes
    const scale=0.45;
    [[pc1,'#F59E0B','PC1 (max var)'],[pc2,'#A78BFA','PC2']].forEach(([v,col,lbl])=>{
      ctx.beginPath();
      ctx.moveTo(ptX(c.x-v.x*scale),ptY(c.y-v.y*scale));
      ctx.lineTo(ptX(c.x+v.x*scale),ptY(c.y+v.y*scale));
      ctx.strokeStyle=col;ctx.lineWidth=3;ctx.shadowColor=col;ctx.shadowBlur=10;ctx.stroke();ctx.shadowBlur=0;
      // Arrowhead
      const ex=ptX(c.x+v.x*scale),ey=ptY(c.y+v.y*scale);
      const nx=-v.y,ny=v.x;
      ctx.beginPath();
      ctx.moveTo(ex,ey);
      ctx.lineTo(ex-v.x*8*W/600+nx*5,ey-(-v.y)*8*H/440+ny*5);
      ctx.lineTo(ex-v.x*8*W/600-nx*5,ey-(-v.y)*8*H/440-ny*5);
      ctx.fillStyle=col;ctx.fill();
      ctx.fillStyle=col;ctx.font='bold 12px Inter';ctx.textAlign='left';
      ctx.fillText(lbl,ex+8,ey+4);
    });

    // Projected points on PC1
    projections.forEach(proj=>{
      ctx.beginPath();ctx.arc(ptX(proj.x),ptY(proj.y),4,0,Math.PI*2);
      ctx.fillStyle='rgba(245,158,11,0.7)';ctx.fill();
    });

    // Data points
    points.forEach(p=>{
      ctx.beginPath();ctx.arc(ptX(p.x),ptY(p.y),7,0,Math.PI*2);
      ctx.fillStyle='rgba(124,58,237,0.8)';ctx.shadowColor='#7C3AED';ctx.shadowBlur=10;ctx.fill();ctx.shadowBlur=0;
    });

    // Centroid
    ctx.beginPath();ctx.arc(ptX(c.x),ptY(c.y),5,0,Math.PI*2);
    ctx.fillStyle='#fff';ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.5)';ctx.font='10px Inter';ctx.textAlign='left';
    ctx.fillText('μ',ptX(c.x)+8,ptY(c.y)+4);

    // Variance explained
    const cov=covariance();
    const varPC1=points.reduce((s,p)=>{
      const d=(p.x-c.x)*pc1.x+(p.y-c.y)*pc1.y;
      return s+d**2;
    },0)/points.length;
    const varPC2=points.reduce((s,p)=>{
      const d=(p.x-c.x)*pc2.x+(p.y-c.y)*pc2.y;
      return s+d**2;
    },0)/points.length;
    const total=varPC1+varPC2;
    const ev1=(varPC1/total*100).toFixed(1),ev2=(varPC2/total*100).toFixed(1);
    document.getElementById('pca-ev1').textContent=ev1+'%';
    document.getElementById('pca-ev2').textContent=ev2+'%';
    drawPie(parseFloat(ev1)/100);
    renderKatex(document.getElementById('pca-formula'),
      `X=U\\Sigma V^T,\\ PC_1\\text{ explains }${ev1}\\%`);
  }

  function drawPie(ratio){
    const pc=document.getElementById('pca-pie');
    const mctx=pc.getContext('2d');
    mctx.clearRect(0,0,200,80);
    const cx=40,cy=40,r=35;
    mctx.beginPath();mctx.moveTo(cx,cy);
    mctx.arc(cx,cy,r,0,Math.PI*2*ratio);
    mctx.closePath();mctx.fillStyle='rgba(245,158,11,0.8)';mctx.fill();
    mctx.beginPath();mctx.moveTo(cx,cy);
    mctx.arc(cx,cy,r,Math.PI*2*ratio,Math.PI*2);
    mctx.closePath();mctx.fillStyle='rgba(163,85,247,0.3)';mctx.fill();
    mctx.strokeStyle='rgba(255,255,255,0.2)';mctx.lineWidth=1;mctx.stroke();
    mctx.fillStyle='rgba(255,255,255,0.5)';mctx.font='11px Inter';mctx.textAlign='left';
    mctx.fillStyle='#FCD34D';mctx.fillText('PC1',80,25);
    mctx.fillStyle='#A78BFA';mctx.fillText('PC2',80,45);
  }

  window.pcaSetAngle=function(v){
    angle=parseFloat(v)*Math.PI/180;
    document.getElementById('pca-angle-val').textContent=v+'°';
    drawPCA();
  };
  window.pcaCompute=function(){
    if(points.length<3)return;
    const cov=covariance();
    const e=eigendecomp(cov);
    angle=Math.atan2(e.v1.y,e.v1.x);
    document.getElementById('pca-angle').value=Math.round(angle*180/Math.PI);
    document.getElementById('pca-angle-val').textContent=Math.round(angle*180/Math.PI)+'°';
    drawPCA();
  };
  window.pcaClear=function(){ points=[]; drawPCA(); };
  window.pcaRandomBlob=function(){
    points=[];
    const a=Math.random()*Math.PI;
    for(let i=0;i<40;i++){
      const t=Math.random()*Math.PI*2,r=Math.random()*0.3;
      points.push({
        x:Math.max(0.05,Math.min(0.95,0.5+Math.cos(a)*Math.cos(t)*r*2-Math.sin(a)*Math.sin(t)*r*0.4)),
        y:Math.max(0.05,Math.min(0.95,0.5+Math.sin(a)*Math.cos(t)*r*2+Math.cos(a)*Math.sin(t)*r*0.4)),
      });
    }
    drawPCA();
  };

  canvas.addEventListener('click',e=>{
    const rect=canvas.getBoundingClientRect();
    const mx=(e.clientX-rect.left)*(W/rect.width);
    const my=(e.clientY-rect.top)*(canvas.height/rect.height);
    points.push({x:fromX(mx),y:fromY(my)});
    drawPCA();
  });

  renderKatex(document.getElementById('pca-formula'),
    `X=U\\Sigma V^T \\Rightarrow \\text{project onto }U_k`);
  drawPCA();
}
