/* ══════════════════════════════════════════
   TRANSFORMER / ATTENTION LAB
   ══════════════════════════════════════════ */
function renderTransformer(root) {
  const tokens = ['The','cat','sat','on','mat'];
  let Q_scale=1, headNum=1, seqLen=5;

  root.innerHTML=`
  <div class="lab-page">
    ${backBtn('Attention Mechanism / Transformer', '🎯')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:540px;">
        <canvas id="attn-canvas"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          Click any token to highlight which tokens it attends to. Brighter = stronger attention.
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>📝 Input Tokens</h4>
          <div id="attn-tokens" style="display:flex;gap:0.4rem;flex-wrap:wrap;"></div>
        </div>
        <div class="control-card">
          <h4>🔍 Query Scale (temperature)</h4>
          <div class="slider-row">
            <label>1/√d_k scale <span class="val" id="attn-scale-val">1.0</span></label>
            <input type="range" id="attn-scale" min="0.1" max="3" step="0.1" value="1"
              oninput="attnSetScale(this.value)">
          </div>
        </div>
        <div class="control-card">
          <h4>📐 Formula</h4>
          <div class="formula-box" id="attn-formula"></div>
        </div>
        <div class="control-card">
          <h4>📊 Attention Row (selected token)</h4>
          <div id="attn-row" style="font-family:var(--font-mono);font-size:0.8rem;line-height:2;color:var(--cyan);"></div>
        </div>
        <div class="control-card">
          <h4>💡 Key Concepts</h4>
          <ul style="font-size:0.82rem;color:var(--text-secondary);line-height:2;padding-left:1.2rem;">
            <li><b style="color:#FCD34D">Q</b>uery — what am I looking for?</li>
            <li><b style="color:#6EE7B7">K</b>ey — what do I contain?</li>
            <li><b style="color:#A78BFA">V</b>alue — what do I provide?</li>
          </ul>
        </div>
      </div>
    </div>
  </div>`;

  const canvas=document.getElementById('attn-canvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.parentElement.clientWidth-48;
  canvas.height=460;
  const W=canvas.width, H=canvas.height;

  // Random Q,K,V matrices per token
  const dim=4;
  let Qs,Ks,Vs,attnMatrix;
  let selected=0;

  function initQKV(){
    Qs=tokens.map(()=>Array.from({length:dim},()=>(Math.random()-0.5)*2));
    Ks=tokens.map(()=>Array.from({length:dim},()=>(Math.random()-0.5)*2));
    Vs=tokens.map(()=>Array.from({length:dim},()=>(Math.random()-0.5)*2));
  }

  function dot(a,b){ return a.reduce((s,v,i)=>s+v*b[i],0); }
  function softmax(arr){
    const mx=Math.max(...arr);
    const exp=arr.map(v=>Math.exp((v-mx)*Q_scale));
    const sum=exp.reduce((a,b)=>a+b,0);
    return exp.map(v=>v/sum);
  }

  function computeAttention(){
    attnMatrix=Qs.map((q,i)=>{
      const scores=Ks.map(k=>dot(q,k)/Math.sqrt(dim));
      return softmax(scores);
    });
  }

  function draw(){
    ctx.clearRect(0,0,W,H);
    computeAttention();

    const n=tokens.length;
    const heatSize=Math.min(W*0.45,H-80)/n;
    const hmOx=40, hmOy=(H-(n*heatSize))/2;

    // ── Heatmap ──
    ctx.fillStyle='rgba(255,255,255,0.4)';
    ctx.font='12px Inter';ctx.textAlign='center';
    ctx.fillText('Attention Heatmap (Query × Key)', hmOx+n*heatSize/2, hmOy-14);

    for(let i=0;i<n;i++){
      for(let j=0;j<n;j++){
        const v=attnMatrix[i][j];
        const alpha=v;
        ctx.fillStyle=`rgba(124,58,237,${alpha*0.9+0.05})`;
        ctx.strokeStyle=i===selected?'rgba(245,158,11,0.7)':'rgba(255,255,255,0.05)';
        ctx.lineWidth=i===selected?2:0.5;
        ctx.fillRect(hmOx+j*heatSize, hmOy+i*heatSize, heatSize-2, heatSize-2);
        ctx.strokeRect(hmOx+j*heatSize, hmOy+i*heatSize, heatSize-2, heatSize-2);
        ctx.fillStyle='rgba(255,255,255,0.85)';
        ctx.font='bold 10px JetBrains Mono';ctx.textAlign='center';
        ctx.fillText(v.toFixed(2), hmOx+j*heatSize+heatSize/2, hmOy+i*heatSize+heatSize/2+4);
      }
    }

    // Row/col labels
    tokens.forEach((t,i)=>{
      const x=hmOx+i*heatSize+heatSize/2;
      const y=hmOy+i*heatSize+heatSize/2;
      ctx.fillStyle='rgba(255,255,255,0.5)';ctx.font='10px Inter';
      ctx.textAlign='right';ctx.fillText(t, hmOx-6, y+4);     // row
      ctx.textAlign='center';ctx.fillText(t, x, hmOy-4);       // col
    });

    // ── Attention flow arrows ──
    const flowX = hmOx+n*heatSize+80;
    const tokenH = H/(n+1);
    const tokenW = 90;

    tokens.forEach((t,i)=>{
      const ty=tokenH*(i+1);
      const isSelected=i===selected;
      ctx.fillStyle=isSelected?'rgba(124,58,237,0.3)':'rgba(255,255,255,0.05)';
      ctx.strokeStyle=isSelected?'rgba(124,58,237,0.9)':'rgba(255,255,255,0.15)';
      ctx.lineWidth=isSelected?2:1;
      ctx.beginPath();ctx.roundRect(flowX,ty-16,tokenW,32,8);ctx.fill();ctx.stroke();
      ctx.fillStyle=isSelected?'#A78BFA':'rgba(255,255,255,0.5)';
      ctx.font=`bold 12px Inter`;ctx.textAlign='center';
      ctx.fillText(t,flowX+tokenW/2,ty+5);
    });

    // Arrows from selected token to others
    const row=attnMatrix[selected];
    row.forEach((v,j)=>{
      const ty=tokenH*(j+1);
      const alpha=v*0.9;
      ctx.strokeStyle=`rgba(6,182,212,${alpha})`;
      ctx.lineWidth=1+v*4;
      ctx.beginPath();
      ctx.moveTo(flowX+tokenW, tokenH*(selected+1));
      ctx.lineTo(flowX+tokenW+30, ty);
      ctx.stroke();
    });

    // Output update
    document.getElementById('attn-tokens').innerHTML=tokens.map((t,i)=>`
      <span class="badge ${i===selected?'badge-purple':'badge-cyan'}"
        onclick="attnSelect(${i})"
        style="cursor:pointer;${i===selected?'box-shadow:0 0 10px rgba(124,58,237,0.6);':''}">${t}</span>`).join('');

    const rowEl=document.getElementById('attn-row');
    rowEl.innerHTML=row.map((v,j)=>`<span style="color:${v>0.3?'var(--cyan)':'rgba(255,255,255,0.3)'};">"${tokens[j]}": ${v.toFixed(3)}</span>`).join('<br>');
  }

  window.attnSelect=function(i){ selected=i; draw(); };
  window.attnSetScale=function(v){
    Q_scale=parseFloat(v);
    document.getElementById('attn-scale-val').textContent=parseFloat(v).toFixed(1);
    draw();
  };

  renderKatex(document.getElementById('attn-formula'),
    `\\text{Attention}(Q,K,V)=\\text{softmax}\\!\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right)V`);

  initQKV();
  draw();

  canvas.addEventListener('click', e=>{
    const rect=canvas.getBoundingClientRect();
    const mx=(e.clientX-rect.left)*(W/rect.width);
    const my=(e.clientY-rect.top)*(canvas.height/rect.height);
    const n=tokens.length;
    const heatSize=Math.min(W*0.45,H-80)/n;
    const hmOx=40,hmOy=(H-(n*heatSize))/2;
    for(let i=0;i<n;i++){
      for(let j=0;j<n;j++){
        if(mx>hmOx+j*heatSize&&mx<hmOx+(j+1)*heatSize&&
           my>hmOy+i*heatSize&&my<hmOy+(i+1)*heatSize){
          selected=i; draw(); return;
        }
      }
    }
  });
}
