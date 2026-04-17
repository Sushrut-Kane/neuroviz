/* ══════════════════════════════════════════
   LSTM LAB — Interactive Gates
   ══════════════════════════════════════════ */
function renderLSTM(root) {
  root.innerHTML = `
  <div class="lab-page">
    ${backBtn('LSTM — Long Short-Term Memory', '🔐')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:560px;">
        <canvas id="lstm-canvas"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          Adjust sliders → watch all gates recompute in real time
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>🎛️ Inputs</h4>
          <div class="slider-row">
            <label>x_t (input) <span class="val" id="lstm-x-val">0.50</span></label>
            <input type="range" min="-1" max="1" step="0.01" value="0.5" id="lstm-x" oninput="lstmUpdate()">
          </div>
          <div class="slider-row">
            <label>h_(t-1) (prev hidden) <span class="val" id="lstm-h-val">0.30</span></label>
            <input type="range" min="-1" max="1" step="0.01" value="0.3" id="lstm-h" oninput="lstmUpdate()">
          </div>
          <div class="slider-row">
            <label>C_(t-1) (prev cell) <span class="val" id="lstm-c-val">0.20</span></label>
            <input type="range" min="-1" max="1" step="0.01" value="0.2" id="lstm-c" oninput="lstmUpdate()">
          </div>
        </div>
        <div class="control-card">
          <h4>🚪 Gate Values</h4>
          <div id="lstm-gates"></div>
        </div>
        <div class="control-card">
          <h4>📐 Active Formula</h4>
          <div class="formula-box" id="lstm-formula"></div>
        </div>
        <div class="output-display">
          <div class="output-label">Cell State C_t</div>
          <div class="output-val" id="lstm-ct">—</div>
          <div class="divider"></div>
          <div class="output-label">Hidden State h_t</div>
          <div class="output-val" id="lstm-ht" style="color:var(--cyan)">—</div>
        </div>
      </div>
    </div>
  </div>`;

  const canvas = document.getElementById('lstm-canvas');
  const ctx    = canvas.getContext('2d');
  canvas.width  = canvas.parentElement.clientWidth - 48;
  canvas.height = 500;
  const W = canvas.width, H = canvas.height;

  function sig(z){ return 1/(1+Math.exp(-z)); }
  function tanh(z){ return Math.tanh(z); }

  // Fixed weights for the LSTM (1-d simplified)
  const Wf=0.6, Uf=0.4, bf=0.1;
  const Wi=0.5, Ui=0.3, bi=-0.1;
  const Wc=0.7, Uc=0.2, bc=0.0;
  const Wo=0.4, Uo=0.6, bo=0.0;

  function lstmUpdate() {
    const x   = parseFloat(document.getElementById('lstm-x').value);
    const h   = parseFloat(document.getElementById('lstm-h').value);
    const c_prev = parseFloat(document.getElementById('lstm-c').value);

    document.getElementById('lstm-x-val').textContent = x.toFixed(2);
    document.getElementById('lstm-h-val').textContent = h.toFixed(2);
    document.getElementById('lstm-c-val').textContent = c_prev.toFixed(2);

    const f  = sig(Wf*x + Uf*h + bf);    // forget gate
    const i  = sig(Wi*x + Ui*h + bi);    // input gate
    const g  = tanh(Wc*x + Uc*h + bc);   // cell gate
    const o  = sig(Wo*x + Uo*h + bo);    // output gate
    const ct = f*c_prev + i*g;
    const ht = o*tanh(ct);

    document.getElementById('lstm-ct').textContent = ct.toFixed(4);
    document.getElementById('lstm-ht').textContent = ht.toFixed(4);

    // Gate display
    document.getElementById('lstm-gates').innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
        <div class="gate-box" style="background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.4);color:#FCA5A5;">
          🚫 Forget<br><b>${f.toFixed(3)}</b>
        </div>
        <div class="gate-box" style="background:rgba(16,185,129,0.15);border:1px solid rgba(16,185,129,0.4);color:#6EE7B7;">
          ➕ Input<br><b>${i.toFixed(3)}</b>
        </div>
        <div class="gate-box" style="background:rgba(6,182,212,0.15);border:1px solid rgba(6,182,212,0.4);color:#67E8F9;">
          📝 Cell<br><b>${g.toFixed(3)}</b>
        </div>
        <div class="gate-box" style="background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.4);color:#FCD34D;">
          📤 Output<br><b>${o.toFixed(3)}</b>
        </div>
      </div>`;

    renderKatex(document.getElementById('lstm-formula'),
      `f_t=${f.toFixed(3)},\\ i_t=${i.toFixed(3)},\\ g_t=${g.toFixed(3)},\\ o_t=${o.toFixed(3)}`);

    drawLSTM(f, i, g, o, ct, ht, c_prev, x, h);
  }

  function drawLSTM(f, i, g, o, ct, ht, c_prev, x, h) {
    ctx.clearRect(0,0,W,H);

    const cellH = 120, cellY = H/2-60;
    const gateW = (W-80)/4, gateH = 80;
    const gateY = 60;

    // Cell state line (horizontal through)
    ctx.beginPath();
    ctx.moveTo(30, cellY+cellH/2);
    ctx.lineTo(W-30, cellY+cellH/2);
    ctx.strokeStyle = 'rgba(6,182,212,0.4)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // C_prev label
    ctx.fillStyle = '#67E8F9';
    ctx.font = '11px JetBrains Mono';
    ctx.textAlign = 'left';
    ctx.fillText(`C_{t-1}=${c_prev.toFixed(2)}`, 34, cellY+cellH/2-8);
    ctx.fillStyle = '#fff';
    ctx.font = '11px JetBrains Mono';
    ctx.textAlign = 'right';
    ctx.fillText(`C_t=${ct.toFixed(3)}`, W-34, cellY+cellH/2-8);

    const gateColors = [
      {name:'Forget f',val:f,  col:'rgba(239,68,68,', text:'#FCA5A5', x:80},
      {name:'Input i', val:i,  col:'rgba(16,185,129,',text:'#6EE7B7', x:80+gateW},
      {name:'Cell g',  val:g,  col:'rgba(6,182,212,', text:'#67E8F9', x:80+gateW*2},
      {name:'Output o',val:o,  col:'rgba(245,158,11,',text:'#FCD34D', x:80+gateW*3},
    ];

    const bottomY = cellY+cellH+20;

    gateColors.forEach(gc => {
      const intensity = Math.abs(gc.val);
      // Gate box
      ctx.fillStyle = gc.col + (0.1+intensity*0.3)+')';
      ctx.strokeStyle = gc.col+'0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(gc.x-30, gateY, gateW-10, gateH, 10);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = gc.text;
      ctx.font = 'bold 11px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(gc.name, gc.x+gateW/2-20, gateY+24);
      ctx.font = 'bold 16px JetBrains Mono';
      ctx.fillText(gc.val.toFixed(3), gc.x+gateW/2-20, gateY+52);

      // Arrow down from gate to cell line
      ctx.beginPath();
      ctx.moveTo(gc.x+gateW/2-20, gateY+gateH);
      ctx.lineTo(gc.x+gateW/2-20, cellY+cellH/2);
      ctx.strokeStyle = gc.col+'0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // x_t and h_t inputs (bottom)
    const inputsY = H-60;
    [
      {label:`x_t=${x.toFixed(2)}`, cx:W*0.35},
      {label:`h_{t-1}=${h.toFixed(2)}`,cx: W*0.65},
    ].forEach(inp => {
      ctx.fillStyle = 'rgba(124,58,237,0.2)';
      ctx.strokeStyle = 'rgba(124,58,237,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(inp.cx-40, inputsY-16, 80, 28, 8);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#A78BFA';
      ctx.font = 'bold 11px JetBrains Mono';
      ctx.textAlign = 'center';
      ctx.fillText(inp.label, inp.cx, inputsY+2);
      ctx.beginPath();
      ctx.moveTo(inp.cx, inputsY-16);
      ctx.lineTo(inp.cx, bottomY);
      ctx.strokeStyle = 'rgba(124,58,237,0.3)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3,3]);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // Output h_t
    ctx.fillStyle = 'rgba(16,185,129,0.2)';
    ctx.strokeStyle = 'rgba(16,185,129,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(W/2-50, 10, 100, 36, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6EE7B7';
    ctx.font = 'bold 12px JetBrains Mono';
    ctx.textAlign = 'center';
    ctx.fillText(`h_t = ${ht.toFixed(3)}`, W/2, 34);
  }

  window.lstmUpdate = lstmUpdate;
  lstmUpdate();
}
