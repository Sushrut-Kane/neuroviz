/* ══════════════════════════════════════════
   RANDOM FOREST LAB
   ══════════════════════════════════════════ */
function renderRF(root) {
  let nTrees=3, maxDepth=3, points=[];
  // Generate sample points
  for(let i=0;i<15;i++) points.push({x:Math.random()*0.45,y:Math.random(),cls:0});
  for(let i=0;i<15;i++) points.push({x:0.55+Math.random()*0.45,y:Math.random(),cls:1});

  root.innerHTML=`
  <div class="lab-page">
    ${backBtn('Random Forest', '🌳')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:520px;">
        <canvas id="rf-canvas"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          Click to add points. Forest votes majority class per region.
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>🌳 Number of Trees</h4>
          <div class="slider-row">
            <label>N trees <span class="val" id="rf-n-val">3</span></label>
            <input type="range" id="rf-n" min="1" max="7" step="1" value="3" oninput="rfUpdate()">
          </div>
        </div>
        <div class="control-card">
          <h4>🌿 Max Depth</h4>
          <div class="slider-row">
            <label>depth <span class="val" id="rf-d-val">3</span></label>
            <input type="range" id="rf-d" min="1" max="5" step="1" value="3" oninput="rfUpdate()">
          </div>
        </div>
        <div class="control-card">
          <button class="btn btn-ghost btn-sm" onclick="rfClear()">Clear Points</button>
          <button class="btn btn-ghost btn-sm" onclick="rfAddRandom()">+ Random</button>
        </div>
        <div class="control-card">
          <h4>📐 Key Idea</h4>
          <div class="formula-box" id="rf-formula"></div>
        </div>
        <div class="control-card">
          <h4>📊 Ensemble Votes</h4>
          <div id="rf-votes" style="font-family:var(--font-mono);font-size:0.8rem;line-height:2;color:var(--text-secondary);"></div>
        </div>
        <div class="control-card">
          <h4>💡 Why Random?</h4>
          <p style="font-size:0.82rem;">Each tree uses a <b style="color:var(--cyan)">random subset</b> of data (bagging) and features. Diversity reduces correlation → lower variance.</p>
        </div>
      </div>
    </div>
  </div>`;

  const canvas=document.getElementById('rf-canvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.parentElement.clientWidth-48;
  canvas.height=440;
  const W=canvas.width,H=canvas.height;
  const pad=40;

  function ptX(x){return pad+x*(W-2*pad);}
  function ptY(y){return H-pad-y*(H-2*pad);}
  function fromX(cx){return(cx-pad)/(W-2*pad);}
  function fromY(cy){return(H-pad-cy)/(H-2*pad);}

  // Simple axis-aligned decision tree
  function buildTree(pts,depth){
    if(depth===0||pts.length<3) return{leaf:true,cls:majority(pts)};
    const allCls=pts.map(p=>p.cls);
    if(new Set(allCls).size===1) return{leaf:true,cls:allCls[0]};
    // Try splits on x and y
    let bestSplit=null,bestGini=Infinity;
    ['x','y'].forEach(feat=>{
      const vals=pts.map(p=>p[feat]).sort((a,b)=>a-b);
      for(let i=0;i<vals.length-1;i++){
        const thr=(vals[i]+vals[i+1])/2;
        const left=pts.filter(p=>p[feat]<=thr);
        const right=pts.filter(p=>p[feat]>thr);
        if(!left.length||!right.length) continue;
        const gini=giniImpurity(left,right,pts.length);
        if(gini<bestGini){bestGini=gini;bestSplit={feat,thr,left,right};}
      }
    });
    if(!bestSplit) return{leaf:true,cls:majority(pts)};
    return{
      leaf:false, feat:bestSplit.feat, thr:bestSplit.thr,
      left:buildTree(bestSplit.left,depth-1),
      right:buildTree(bestSplit.right,depth-1),
    };
  }

  function majority(pts){
    const c=[0,0];
    pts.forEach(p=>c[p.cls]++);
    return c[0]>=c[1]?0:1;
  }

  function giniImpurity(left,right,total){
    function gini(pts){
      const c=[0,0];pts.forEach(p=>c[p.cls]++);
      const n=pts.length;
      return 1-c.reduce((s,v)=>s+(v/n)**2,0);
    }
    return(left.length/total)*gini(left)+(right.length/total)*gini(right);
  }

  function predictTree(tree,p){
    if(tree.leaf) return tree.cls;
    return p[tree.feat]<=tree.thr?predictTree(tree.left,p):predictTree(tree.right,p);
  }

  function bootstrap(pts){
    return Array.from({length:pts.length},()=>pts[Math.floor(Math.random()*pts.length)]);
  }

  function rfUpdate(){
    nTrees=parseInt(document.getElementById('rf-n').value);
    maxDepth=parseInt(document.getElementById('rf-d').value);
    document.getElementById('rf-n-val').textContent=nTrees;
    document.getElementById('rf-d-val').textContent=maxDepth;
    draw();
  }

  function draw(){
    ctx.clearRect(0,0,W,H);
    if(points.length<4){
      ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='15px Inter';ctx.textAlign='center';
      ctx.fillText('Click to add data points (need both classes)',W/2,H/2);
      return;
    }

    const trees=Array.from({length:nTrees},()=>buildTree(bootstrap(points),maxDepth));

    // Decision boundary background
    const res=6;
    for(let cy=0;cy<H;cy+=res){
      for(let cx_=0;cx_<W;cx_+=res){
        const x=fromX(cx_),y=fromY(cy);
        if(x<0||x>1||y<0||y>1) continue;
        const votes=trees.map(t=>predictTree(t,{x,y}));
        const v0=votes.filter(v=>v===0).length;
        const v1=votes.filter(v=>v===1).length;
        const cls=v0>=v1?0:1;
        const confidence=Math.max(v0,v1)/nTrees;
        ctx.fillStyle=cls===0
          ?`rgba(124,58,237,${confidence*0.3})`
          :`rgba(6,182,212,${confidence*0.3})`;
        ctx.fillRect(cx_,cy,res,res);
      }
    }

    // Points
    points.forEach(p=>{
      ctx.beginPath();ctx.arc(ptX(p.x),ptY(p.y),7,0,Math.PI*2);
      const col=p.cls===0?'rgba(124,58,237,0.9)':'rgba(6,182,212,0.9)';
      ctx.fillStyle=col;ctx.shadowColor=col.replace('0.9','0.5');ctx.shadowBlur=8;
      ctx.fill();ctx.shadowBlur=0;
    });

    // Legend
    ctx.fillStyle='rgba(124,58,237,0.8)';ctx.font='11px Inter';ctx.textAlign='left';
    ctx.fillText('● Class 0',W-130,20);
    ctx.fillStyle='rgba(6,182,212,0.8)';
    ctx.fillText('● Class 1',W-130,36);

    // Vote display
    const testPt={x:0.5,y:0.5};
    const votes=trees.map((t,i)=>({tree:i+1,vote:predictTree(t,testPt)}));
    const v0=votes.filter(v=>v.vote===0).length;
    const v1=votes.filter(v=>v.vote===1).length;
    document.getElementById('rf-votes').innerHTML=
      votes.map(v=>`Tree ${v.tree}: <b style="color:${v.vote===0?'#A78BFA':'#67E8F9'}">Class ${v.vote}</b>`).join('<br>')+
      `<br><b>Ensemble → Class ${v0>=v1?0:1}</b>`;

    renderKatex(document.getElementById('rf-formula'),
      `\\hat{y}=\\text{majority}\\{h_1(x),...,h_T(x)\\}`);
  }

  canvas.addEventListener('click',e=>{
    const rect=canvas.getBoundingClientRect();
    const mx=(e.clientX-rect.left)*(W/rect.width);
    const my=(e.clientY-rect.top)*(canvas.height/rect.height);
    const x=fromX(mx),y=fromY(my);
    if(x<0||x>1||y<0||y>1)return;
    const cls=e.shiftKey?1:0;
    points.push({x,y,cls});draw();
  });
  canvas.addEventListener('contextmenu',e=>{
    e.preventDefault();
    const rect=canvas.getBoundingClientRect();
    const mx=(e.clientX-rect.left)*(W/rect.width);
    const my=(e.clientY-rect.top)*(canvas.height/rect.height);
    const x=fromX(mx),y=fromY(my);
    if(x<0||x>1||y<0||y>1)return;
    points.push({x,y,cls:1});draw();
  });

  window.rfClear=function(){ points=[]; draw(); };
  window.rfAddRandom=function(){
    for(let i=0;i<8;i++) points.push({x:Math.random()*0.45,y:Math.random(),cls:0});
    for(let i=0;i<8;i++) points.push({x:0.55+Math.random()*0.45,y:Math.random(),cls:1});
    draw();
  };
  window.rfUpdate=rfUpdate;
  draw();
}
