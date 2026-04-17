/* ══════════════════════════════════════════
   K-MEANS CLUSTERING LAB
   ══════════════════════════════════════════ */
function renderKMeans(root) {
  let points=[], centroids=[], K=3, iteration=0, converged=false;
  const colors=['#7C3AED','#06B6D4','#10B981','#F59E0B','#EF4444','#EC4899'];

  root.innerHTML = `
  <div class="lab-page">
    ${backBtn('K-Means Clustering', '🎯')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:520px;">
        <canvas id="km-canvas" style="cursor:crosshair;"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          🖱️ Click to add data points, then press Step or Auto Run.
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>🔢 Number of Clusters (K)</h4>
          <div class="slider-row">
            <label>K <span class="val" id="km-k-val">3</span></label>
            <input type="range" id="km-k" min="2" max="6" step="1" value="3" oninput="kmSetK(this.value)">
          </div>
        </div>
        <div class="control-card">
          <button class="btn btn-primary" style="width:100%;" onclick="kmStep()">⏭ Step</button>
          <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;" onclick="kmAuto()">▶ Auto Run</button>
          <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;" onclick="kmReset()">↺ Reset</button>
          <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;" onclick="kmAddBlobs()">🎲 Random Blobs</button>
        </div>
        <div class="control-card">
          <h4>📊 Status</h4>
          <div style="font-family:var(--font-mono);font-size:0.85rem;line-height:2;">
            Iteration: <span id="km-iter" style="color:var(--cyan);">0</span><br>
            Points: <span id="km-pts" style="color:var(--cyan);">0</span><br>
            Status: <span id="km-status" style="color:var(--green);">Ready</span>
          </div>
        </div>
        <div class="control-card">
          <h4>📐 Algorithm</h4>
          <div class="formula-box" id="km-formula"></div>
        </div>
        <div class="control-card">
          <h4>📉 Inertia (WCSS)</h4>
          <div class="output-val" id="km-inertia" style="font-size:1.3rem;font-family:var(--font-mono);color:var(--green);">—</div>
        </div>
      </div>
    </div>
  </div>`;

  const canvas=document.getElementById('km-canvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.parentElement.clientWidth-48;
  canvas.height=460;
  const W=canvas.width,H=canvas.height;
  const pad=30;

  function ptX(x){return pad+x*(W-2*pad);}
  function ptY(y){return H-pad-y*(H-2*pad);}
  function fromX(cx){return(cx-pad)/(W-2*pad);}
  function fromY(cy){return(H-pad-cy)/(H-2*pad);}

  function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}

  function assignClusters(){
    points.forEach(p=>{
      let bestD=Infinity,bestK=0;
      centroids.forEach((c,k)=>{
        const d=dist(p,c);
        if(d<bestD){bestD=d;bestK=k;}
      });
      p.cluster=bestK;
    });
  }

  function updateCentroids(){
    const newC=centroids.map((_,k)=>{
      const pts=points.filter(p=>p.cluster===k);
      if(pts.length===0) return centroids[k];
      return {x:pts.reduce((s,p)=>s+p.x,0)/pts.length,
              y:pts.reduce((s,p)=>s+p.y,0)/pts.length};
    });
    const moved=newC.some((c,k)=>dist(c,centroids[k])>0.001);
    centroids=newC;
    return moved;
  }

  function inertia(){
    return points.reduce((s,p)=>s+dist(p,centroids[p.cluster]||{x:0,y:0})**2,0);
  }

  function draw(){
    ctx.clearRect(0,0,W,H);

    // Voronoi-style background shading
    if(centroids.length>0){
      const id=ctx.createImageData(W,H);
      for(let cy2=0;cy2<H;cy2+=2){
        for(let cx2=0;cx2<W;cx2+=2){
          const x=fromX(cx2),y=fromY(cy2);
          let bestD=Infinity,bestK=0;
          centroids.forEach((c,k)=>{
            const d=dist({x,y},c);
            if(d<bestD){bestD=d;bestK=k;}
          });
          const c=hexToRgb(colors[bestK]);
          for(let dy2=0;dy2<2;dy2++){
            for(let dx2=0;dx2<2;dx2++){
              const idx=4*((cy2+dy2)*W+(cx2+dx2));
              id.data[idx]=c.r;id.data[idx+1]=c.g;id.data[idx+2]=c.b;id.data[idx+3]=25;
            }
          }
        }
      }
      ctx.putImageData(id,0,0);
    }

    // Draw points
    points.forEach(p=>{
      const c=colors[p.cluster!==undefined?p.cluster:0];
      ctx.beginPath();ctx.arc(ptX(p.x),ptY(p.y),6,0,Math.PI*2);
      ctx.fillStyle=c+'cc';ctx.shadowColor=c;ctx.shadowBlur=8;ctx.fill();ctx.shadowBlur=0;
    });

    // Draw centroids
    centroids.forEach((c,k)=>{
      ctx.beginPath();
      ctx.moveTo(ptX(c.x)-10,ptY(c.y));
      ctx.lineTo(ptX(c.x)+10,ptY(c.y));
      ctx.moveTo(ptX(c.x),ptY(c.y)-10);
      ctx.lineTo(ptX(c.x),ptY(c.y)+10);
      ctx.strokeStyle=colors[k];ctx.lineWidth=3;ctx.stroke();
      ctx.beginPath();ctx.arc(ptX(c.x),ptY(c.y),14,0,Math.PI*2);
      ctx.strokeStyle=colors[k];ctx.lineWidth=2;ctx.stroke();
      ctx.fillStyle='#fff';ctx.font='bold 11px JetBrains Mono';
      ctx.textAlign='center';ctx.fillText(`C${k+1}`,ptX(c.x),ptY(c.y)+4);
    });

    document.getElementById('km-pts').textContent=points.length;
    document.getElementById('km-iter').textContent=iteration;
    if(centroids.length>0&&points.length>0){
      document.getElementById('km-inertia').textContent=inertia().toFixed(4);
    }
  }

  function initCentroids(){
    centroids=[];
    const shuffled=[...points].sort(()=>Math.random()-0.5);
    for(let k=0;k<Math.min(K,shuffled.length);k++){
      centroids.push({x:shuffled[k].x,y:shuffled[k].y});
    }
    iteration=0;converged=false;
    document.getElementById('km-status').textContent='Initialized';
    document.getElementById('km-status').style.color='var(--amber)';
    assignClusters();draw();
  }

  window.kmStep=function(){
    if(points.length<K){alert('Add more points!');return;}
    if(centroids.length===0) initCentroids();
    if(converged){document.getElementById('km-status').textContent='Converged';return;}
    assignClusters();
    const moved=updateCentroids();
    iteration++;
    if(!moved){
      converged=true;
      document.getElementById('km-status').textContent='✅ Converged!';
      document.getElementById('km-status').style.color='var(--green)';
    }
    renderKatex(document.getElementById('km-formula'),
      `\\mu_k = \\frac{1}{|C_k|}\\sum_{x\\in C_k}x`);
    draw();
  };

  window.kmAuto=function(){
    if(points.length<K) return;
    if(centroids.length===0) initCentroids();
    const id=setInterval(()=>{
      if(converged||!document.getElementById('km-canvas')){clearInterval(id);return;}
      kmStep();
    },400);
  };

  window.kmReset=function(){
    centroids=[];iteration=0;converged=false;
    points.forEach(p=>delete p.cluster);
    document.getElementById('km-status').textContent='Ready';
    document.getElementById('km-status').style.color='var(--green)';
    draw();
  };

  window.kmSetK=function(v){
    K=parseInt(v);document.getElementById('km-k-val').textContent=v;
    window.kmReset();
  };

  window.kmAddBlobs=function(){
    const centers=[{x:0.25,y:0.7},{x:0.75,y:0.7},{x:0.5,y:0.25}].slice(0,K);
    centers.forEach(c=>{
      for(let i=0;i<15;i++){
        points.push({x:Math.max(0,Math.min(1,c.x+(Math.random()-0.5)*0.2)),
                     y:Math.max(0,Math.min(1,c.y+(Math.random()-0.5)*0.2))});
      }
    });
    window.kmReset();
    draw();
  };

  canvas.addEventListener('click',e=>{
    const rect=canvas.getBoundingClientRect();
    const mx=(e.clientX-rect.left)*(W/rect.width);
    const my=(e.clientY-rect.top)*(canvas.height/rect.height);
    const x=fromX(mx),y=fromY(my);
    if(x<0||x>1||y<0||y>1)return;
    points.push({x,y});
    if(centroids.length>0){assignClusters();}
    draw();
  });

  renderKatex(document.getElementById('km-formula'),
    `\\arg\\min_{C}\\sum_{k=1}^{K}\\sum_{x\\in C_k}\\|x-\\mu_k\\|^2`);
  draw();
}
