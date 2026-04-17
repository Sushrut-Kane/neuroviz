/* ══════════════════════════════════════════
   BACKPROPAGATION LAB
   ══════════════════════════════════════════ */
function renderBackprop(root) {
  let layers=[2,3,1], weights=[], lr=0.5;

  root.innerHTML=`
  <div class="lab-page">
    ${backBtn('Backpropagation — Chain Rule Visualizer', '🔄')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:540px;">
        <canvas id="bp-canvas"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          Click <b style="color:var(--cyan)">Forward →</b> then <b style="color:var(--amber)">Backward ←</b> to see gradient flow step by step
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>🎚️ Learning Rate η</h4>
          <div class="slider-row">
            <label>η <span class="val" id="bp-lr-val">0.50</span></label>
            <input type="range" id="bp-lr" min="0.01" max="2" step="0.01" value="0.5" oninput="bpSetLR(this.value)">
          </div>
        </div>
        <div class="control-card">
          <h4>📥 Inputs & Target</h4>
          <div class="slider-row">
            <label>x₁ <span class="val" id="bp-x1-val">0.50</span></label>
            <input type="range" id="bp-x1" min="0" max="1" step="0.01" value="0.5" oninput="bpForward()">
          </div>
          <div class="slider-row">
            <label>x₂ <span class="val" id="bp-x2-val">0.80</span></label>
            <input type="range" id="bp-x2" min="0" max="1" step="0.01" value="0.8" oninput="bpForward()">
          </div>
          <div class="slider-row">
            <label>Target y <span class="val" id="bp-y-val">1.00</span></label>
            <input type="range" id="bp-y" min="0" max="1" step="0.01" value="1.0" oninput="bpForward()">
          </div>
        </div>
        <div class="control-card">
          <button class="btn btn-primary" style="width:100%;" onclick="bpForward()">→ Forward Pass</button>
          <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;" onclick="bpBackward()">← Backward Pass</button>
          <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;" onclick="bpUpdate()">⬆ Update Weights</button>
          <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;" onclick="bpTrain100()">🏃 Train 100 steps</button>
        </div>
        <div class="control-card">
          <h4>📐 Gradient Formula</h4>
          <div class="formula-box" id="bp-formula"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
          <div class="output-display">
            <div class="output-label">Prediction ŷ</div>
            <div class="output-val" id="bp-pred" style="font-size:1.5rem;"></div>
          </div>
          <div class="output-display" style="border-color:rgba(239,68,68,0.3);">
            <div class="output-label">Loss (MSE)</div>
            <div class="output-val" id="bp-loss" style="color:var(--red);font-size:1.5rem;"></div>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  const canvas=document.getElementById('bp-canvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.parentElement.clientWidth-48;
  canvas.height=460;
  const W=canvas.width,H=canvas.height;

  function sig(z){return 1/(1+Math.exp(-z));}
  function dsig(z){const s=sig(z);return s*(1-s);}

  function initWeights(){
    weights=[];
    for(let l=0;l<layers.length-1;l++){
      const W_=[];
      for(let j=0;j<layers[l+1];j++){
        const row=[];
        for(let i=0;i<layers[l];i++) row.push((Math.random()-0.5)*2);
        W_.push(row);
      }
      weights.push(W_);
    }
  }
  initWeights();

  let preactiv=[],activat=[],grads=[];
  let mode='idle'; // 'forward','backward','updated'

  function forward(xs){
    preactiv=[]; activat=[xs];
    let cur=xs;
    for(let l=0;l<weights.length;l++){
      const z=weights[l].map(row=>row.reduce((s,w,i)=>s+w*cur[i],0));
      const a=z.map(sig);
      preactiv.push(z); activat.push(a);
      cur=a;
    }
    return cur;
  }

  function backward(target){
    grads=weights.map(W=>W.map(row=>row.map(()=>0)));
    let delta=[activat[activat.length-1][0]-target];
    for(let l=weights.length-1;l>=0;l--){
      const newDelta=Array(weights[l][0].length).fill(0);
      weights[l].forEach((row,j)=>{
        row.forEach((w,i)=>{
          grads[l][j][i]=delta[j]*activat[l][i];
          newDelta[i]+=w*delta[j]*dsig(preactiv[l][j]);
        });
      });
      delta=newDelta;
    }
  }

  function getVals(){
    const x1=parseFloat(document.getElementById('bp-x1').value);
    const x2=parseFloat(document.getElementById('bp-x2').value);
    const tgt=parseFloat(document.getElementById('bp-y').value);
    return {x1,x2,tgt};
  }

  window.bpForward=function(){
    const {x1,x2}=getVals();
    document.getElementById('bp-x1-val').textContent=x1.toFixed(2);
    document.getElementById('bp-x2-val').textContent=x2.toFixed(2);
    document.getElementById('bp-y-val').textContent=document.getElementById('bp-y').value;
    const pred=forward([x1,x2]);
    const loss=0.5*(pred[0]-getVals().tgt)**2;
    document.getElementById('bp-pred').textContent=pred[0].toFixed(4);
    document.getElementById('bp-loss').textContent=loss.toFixed(4);
    mode='forward';
    renderKatex(document.getElementById('bp-formula'),
      `\\hat{y}=${pred[0].toFixed(3)},\\ L=\\frac{1}{2}(\\hat{y}-y)^2=${loss.toFixed(4)}`);
    draw();
  };

  window.bpBackward=function(){
    const {tgt}=getVals();
    backward(tgt);
    mode='backward';
    renderKatex(document.getElementById('bp-formula'),
      `\\frac{\\partial L}{\\partial w}=\\delta\\cdot a^{(l-1)},\\ \\delta=(\\hat{y}-y)\\cdot\\sigma'(z)`);
    draw();
  };

  window.bpUpdate=function(){
    const eta=parseFloat(document.getElementById('bp-lr').value);
    weights.forEach((W,l)=>{
      W.forEach((row,j)=>{
        row.forEach((_,i)=>{
          weights[l][j][i]-=eta*(grads[l]?grads[l][j][i]:0);
        });
      });
    });
    mode='updated';
    bpForward();
  };

  window.bpTrain100=function(){
    for(let step=0;step<100;step++){
      const {x1,x2,tgt}=getVals();
      forward([x1,x2]);
      backward(tgt);
      const eta=parseFloat(document.getElementById('bp-lr').value);
      weights.forEach((W,l)=>{
        W.forEach((row,j)=>{
          row.forEach((_,i)=>{
            weights[l][j][i]-=eta*(grads[l]?grads[l][j][i]:0);
          });
        });
      });
    }
    bpForward();
  };

  window.bpSetLR=function(v){document.getElementById('bp-lr-val').textContent=parseFloat(v).toFixed(2);};

  function draw(){
    ctx.clearRect(0,0,W,H);
    const nl=layers.length;
    const xStep=W/(nl+1);
    const nodeR=22;

    const positions=layers.map((count,li)=>{
      const x=xStep*(li+1);
      const yStep=H/(count+1);
      return Array.from({length:count},(_,ni)=>({x,y:yStep*(ni+1)}));
    });

    // Draw edges with gradient/weight color
    for(let l=0;l<nl-1;l++){
      positions[l].forEach((from,fi)=>{
        positions[l+1].forEach((to,ti)=>{
          const w=weights[l]&&weights[l][ti]?weights[l][ti][fi]:0;
          const g=grads[l]&&grads[l][ti]&&mode==='backward'?grads[l][ti][fi]:null;
          const absW=Math.abs(w);

          // Forward: show weight magnitude
          if(mode==='forward'||mode==='idle'||mode==='updated'){
            ctx.strokeStyle=w>0?`rgba(6,182,212,${0.1+absW*0.3})`:`rgba(239,68,68,${0.1+absW*0.3})`;
            ctx.lineWidth=0.8+absW*2;
          } else {
            // Backward: show gradient flow
            const absG=g?Math.abs(g)*5:0;
            ctx.strokeStyle=`rgba(245,158,11,${0.2+Math.min(0.8,absG)})`;
            ctx.lineWidth=1+Math.min(4,absG*3);
          }
          ctx.beginPath();
          ctx.moveTo(from.x+nodeR,from.y);
          ctx.lineTo(to.x-nodeR,to.y);
          ctx.stroke();

          // Weight label
          const lx=(from.x+to.x)/2, ly=(from.y+to.y)/2;
          ctx.fillStyle=mode==='backward'?'#FCD34D':'rgba(255,255,255,0.4)';
          ctx.font='9px JetBrains Mono';ctx.textAlign='center';
          if(mode==='backward'&&g!==null){
            ctx.fillText(`∇${g.toFixed(3)}`,lx,ly-4);
          } else {
            ctx.fillText(w.toFixed(2),lx,ly-4);
          }
        });
      });
    }

    // Neurons
    positions.forEach((row,li)=>{
      row.forEach((pos,ni)=>{
        const val=activat[li]?activat[li][ni]:0;
        const hue=li===0?270:li===nl-1?160:190;
        const grd=ctx.createRadialGradient(pos.x,pos.y,2,pos.x,pos.y,nodeR);
        grd.addColorStop(0,`hsla(${hue},70%,70%,${0.3+val*0.5})`);
        grd.addColorStop(1,`hsla(${hue},70%,30%,0.1)`);
        ctx.beginPath();ctx.arc(pos.x,pos.y,nodeR,0,Math.PI*2);
        ctx.fillStyle=grd;
        ctx.strokeStyle=`hsla(${hue},70%,60%,0.7)`;ctx.lineWidth=2;
        ctx.fill();ctx.stroke();
        ctx.fillStyle='#fff';ctx.font='9px JetBrains Mono';ctx.textAlign='center';
        ctx.fillText(val.toFixed(3),pos.x,pos.y+3);
      });
    });

    // Layer labels
    ['Input','Hidden','Output'].slice(0,nl).forEach((l,li)=>{
      ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='11px Inter';ctx.textAlign='center';
      ctx.fillText(l,xStep*(li+1),H-10);
    });

    // Backprop arrows
    if(mode==='backward'){
      for(let l=nl-2;l>=0;l--){
        const fx=positions[l+1][0].x-nodeR;
        const tx=positions[l][0].x+nodeR;
        const y=H*0.1;
        ctx.beginPath();ctx.moveTo(fx,y);ctx.lineTo(tx+15,y);
        ctx.strokeStyle='rgba(245,158,11,0.6)';ctx.lineWidth=2;
        ctx.setLineDash([6,3]);ctx.stroke();ctx.setLineDash([]);
        ctx.beginPath();ctx.moveTo(tx+15,y);ctx.lineTo(tx+15+8,y-5);
        ctx.lineTo(tx+15+8,y+5);ctx.fillStyle='rgba(245,158,11,0.6)';ctx.fill();
        ctx.fillStyle='#FCD34D';ctx.font='10px Inter';ctx.textAlign='center';
        ctx.fillText('∇',( fx+tx)/2,y-8);
      }
    }
  }

  bpForward();
}
