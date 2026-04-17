/* ══════════════════════════════════════════
   GRU LAB
   ══════════════════════════════════════════ */
function renderGRU(root) {
  root.innerHTML=`
  <div class="lab-page">
    ${backBtn('GRU — Gated Recurrent Unit', '⚙️')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:540px;">
        <canvas id="gru-canvas"></canvas>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>🎛️ Inputs</h4>
          <div class="slider-row">
            <label>x_t <span class="val" id="gru-x-val">0.60</span></label>
            <input type="range" min="-1" max="1" step="0.01" value="0.6" id="gru-x" oninput="gruUpdate()">
          </div>
          <div class="slider-row">
            <label>h_(t-1) <span class="val" id="gru-h-val">0.30</span></label>
            <input type="range" min="-1" max="1" step="0.01" value="0.3" id="gru-h" oninput="gruUpdate()">
          </div>
        </div>
        <div class="control-card">
          <h4>🚪 Gate Values</h4>
          <div id="gru-gates"></div>
        </div>
        <div class="control-card">
          <h4>📐 Formulas</h4>
          <div class="formula-box" id="gru-formula" style="font-size:0.7rem;"></div>
        </div>
        <div class="output-display">
          <div class="output-label">Output h_t</div>
          <div class="output-val" id="gru-ht" style="color:var(--cyan);">—</div>
        </div>
        <div class="control-card">
          <h4>🆚 GRU vs LSTM</h4>
          <div style="font-size:0.82rem;color:var(--text-secondary);line-height:1.8;">
            <b style="color:var(--cyan)">GRU</b> has 2 gates (Update + Reset)<br>
            <b style="color:var(--amber)">LSTM</b> has 4 gates (Forget, Input, Cell, Output)<br>
            GRU is simpler, trains faster. LSTM can remember longer.<br>
            Performance depends on dataset.
          </div>
        </div>
      </div>
    </div>
  </div>`;

  const canvas=document.getElementById('gru-canvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.parentElement.clientWidth-48;
  canvas.height=460;
  const W=canvas.width,H=canvas.height;

  function sig(z){return 1/(1+Math.exp(-z));}
  function tanh(z){return Math.tanh(z);}

  // Fixed weights
  const Wz=0.5,Uz=0.4,bz=0.1;
  const Wr=0.6,Ur=0.3,br=-0.1;
  const Wh=0.7,Uh=0.4,bh=0.0;

  function gruUpdate(){
    const x=parseFloat(document.getElementById('gru-x').value);
    const h=parseFloat(document.getElementById('gru-h').value);
    document.getElementById('gru-x-val').textContent=x.toFixed(2);
    document.getElementById('gru-h-val').textContent=h.toFixed(2);

    const z=sig(Wz*x+Uz*h+bz);     // update gate
    const r=sig(Wr*x+Ur*h+br);     // reset gate
    const hhat=tanh(Wh*x+Uh*(r*h)+bh); // candidate hidden
    const ht=(1-z)*h+z*hhat;         // new hidden

    document.getElementById('gru-ht').textContent=ht.toFixed(4);
    document.getElementById('gru-gates').innerHTML=`
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
        <div class="gate-box" style="background:rgba(6,182,212,0.15);border:1px solid rgba(6,182,212,0.4);color:#67E8F9;">
          🔄 Update z<br><b>${z.toFixed(3)}</b><br><small>How much to update</small>
        </div>
        <div class="gate-box" style="background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.4);color:#FCA5A5;">
          🔁 Reset r<br><b>${r.toFixed(3)}</b><br><small>How much to forget</small>
        </div>
        <div class="gate-box" style="background:rgba(16,185,129,0.15);border:1px solid rgba(16,185,129,0.4);color:#6EE7B7;grid-column:1/-1;">
          📝 Candidate ĥ = ${hhat.toFixed(3)}
        </div>
      </div>`;

    renderKatex(document.getElementById('gru-formula'),
      `z=${z.toFixed(2)},\\ r=${r.toFixed(2)},\\ h_t=(1-z)h_{t-1}+z\\tilde{h}=${ht.toFixed(4)}`);

    draw(x,h,z,r,hhat,ht);
  }

  function draw(x,h,z,r,hhat,ht){
    ctx.clearRect(0,0,W,H);
    const cx=W/2,cy=H/2;

    // Main GRU cell box
    ctx.fillStyle='rgba(255,255,255,0.03)';
    ctx.strokeStyle='rgba(124,58,237,0.4)';ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(cx-180,cy-100,360,200,16);ctx.fill();ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='13px Inter';ctx.textAlign='center';
    ctx.fillText('GRU Cell',cx,cy-114);

    // Inputs
    const inputsInfo=[
      {val:`x_t=${x.toFixed(2)}`,x:cx-100,y:H-60},
      {val:`h_{t-1}=${h.toFixed(2)}`,x:cx+100,y:H-60},
    ];
    inputsInfo.forEach(inp=>{
      ctx.fillStyle='rgba(124,58,237,0.2)';ctx.strokeStyle='rgba(124,58,237,0.6)';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.roundRect(inp.x-45,inp.y-16,90,28,8);ctx.fill();ctx.stroke();
      ctx.fillStyle='#A78BFA';ctx.font='bold 11px JetBrains Mono';ctx.textAlign='center';
      ctx.fillText(inp.val,inp.x,inp.y+2);
    });

    // Gates inside cell
    const gatesInfo=[
      {name:'Update z',val:z,col:'rgba(6,182,212,',x:cx-80,y:cy-40},
      {name:'Reset r',val:r,col:'rgba(239,68,68,',x:cx+80,y:cy-40},
    ];
    gatesInfo.forEach(g=>{
      ctx.fillStyle=g.col+(0.1+g.val*0.4)+')';
      ctx.strokeStyle=g.col+'0.8)';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(g.x,g.y,30,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle='#fff';ctx.font='bold 10px JetBrains Mono';ctx.textAlign='center';
      ctx.fillText(g.name,g.x,g.y-6);
      ctx.fillText(g.val.toFixed(2),g.x,g.y+8);
    });

    // Candidate
    ctx.fillStyle='rgba(16,185,129,0.2)';ctx.strokeStyle='rgba(16,185,129,0.7)';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(cx,cy+30,30,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#6EE7B7';ctx.font='bold 10px JetBrains Mono';ctx.textAlign='center';
    ctx.fillText('h̃',cx,cy+26);ctx.fillText(hhat.toFixed(2),cx,cy+40);

    // Output h_t
    ctx.fillStyle='rgba(245,158,11,0.2)';ctx.strokeStyle='rgba(245,158,11,0.8)';ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(cx-50,20,100,32,8);ctx.fill();ctx.stroke();
    ctx.fillStyle='#FCD34D';ctx.font='bold 12px JetBrains Mono';ctx.textAlign='center';
    ctx.fillText(`h_t=${ht.toFixed(3)}`,cx,42);

    // Combining arrow
    ctx.strokeStyle='rgba(245,158,11,0.4)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(cx,cy-70);ctx.lineTo(cx,52);ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='10px Inter';
    ctx.fillText(`h_t=(1-z)·h_{t-1}+z·h̃`,cx,cy-80);
  }

  window.gruUpdate=gruUpdate;
  gruUpdate();
}
