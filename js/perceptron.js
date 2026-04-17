/* ══════════════════════════════════════════
   PERCEPTRON LAB — Interactive
   ══════════════════════════════════════════ */
function renderPerceptron(root) {
  root.innerHTML = `
  <div class="lab-page">
    ${backBtn('Perceptron', '🧠')}
    <div class="lab-layout">
      <!-- Visualisation -->
      <div class="viz-panel" id="perc-panel" style="min-height:520px;cursor:crosshair;">
        <canvas id="perc-canvas" width="720" height="480"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          🖱️ Drag the <b style="color:var(--cyan)">input values</b> (left circles) or <b style="color:var(--amber)">weights</b> (edge labels) to update the computation
        </p>
      </div>

      <!-- Controls -->
      <div class="control-panel">
        <div class="control-card">
          <h4>⚡ Activation Function</h4>
          <select id="perc-act" onchange="percUpdate()">
            <option value="step">Step</option>
            <option value="sigmoid" selected>Sigmoid</option>
            <option value="relu">ReLU</option>
            <option value="tanh">Tanh</option>
            <option value="leaky_relu">Leaky ReLU</option>
          </select>
        </div>

        <div class="control-card">
          <h4>🎛️ Inputs (drag on canvas or slide)</h4>
          <div class="slider-row">
            <label>x₁ <span class="val" id="x1-val">0.80</span></label>
            <input type="range" id="x1" min="-2" max="2" step="0.01" value="0.8" oninput="percUpdate()">
          </div>
          <div class="slider-row">
            <label>x₂ <span class="val" id="x2-val">0.50</span></label>
            <input type="range" id="x2" min="-2" max="2" step="0.01" value="0.5" oninput="percUpdate()">
          </div>
          <div class="slider-row">
            <label>x₃ <span class="val" id="x3-val">-0.30</span></label>
            <input type="range" id="x3" min="-2" max="2" step="0.01" value="-0.3" oninput="percUpdate()">
          </div>
        </div>

        <div class="control-card">
          <h4>⚖️ Weights</h4>
          <div class="slider-row">
            <label>w₁ <span class="val" id="w1-val">0.60</span></label>
            <input type="range" id="w1" min="-2" max="2" step="0.01" value="0.6" oninput="percUpdate()">
          </div>
          <div class="slider-row">
            <label>w₂ <span class="val" id="w2-val">0.40</span></label>
            <input type="range" id="w2" min="-2" max="2" step="0.01" value="0.4" oninput="percUpdate()">
          </div>
          <div class="slider-row">
            <label>w₃ <span class="val" id="w3-val">-0.20</span></label>
            <input type="range" id="w3" min="-2" max="2" step="0.01" value="-0.2" oninput="percUpdate()">
          </div>
          <div class="slider-row">
            <label>Bias b <span class="val" id="b-val">0.10</span></label>
            <input type="range" id="pb" min="-2" max="2" step="0.01" value="0.1" oninput="percUpdate()">
          </div>
        </div>

        <div class="control-card">
          <h4>📐 Formula</h4>
          <div class="formula-box" id="perc-formula"></div>
        </div>

        <div class="output-display">
          <div class="output-label">z (weighted sum)</div>
          <div class="output-val" id="perc-z">—</div>
          <div class="divider"></div>
          <div class="output-label">Output y = σ(z)</div>
          <div class="output-val" id="perc-out" style="color:var(--cyan)">—</div>
        </div>
      </div>
    </div>
  </div>`;

  const canvas = document.getElementById('perc-canvas');
  const ctx    = canvas.getContext('2d');
  canvas.width  = canvas.parentElement.clientWidth - 48;
  canvas.height = 460;
  const W = canvas.width, H = canvas.height;

  // Node positions
  const inX = 80, outX = W - 80, midY = H / 2;
  const inputY = [midY - 130, midY, midY + 130];
  const IDs = ['x1','x2','x3'];
  const WIDs = ['w1','w2','w3'];

  function sig(z) { return 1/(1+Math.exp(-z)); }
  function relu(z){ return Math.max(0,z); }
  function tanh2(z){ return Math.tanh(z); }
  function step(z){ return z>=0?1:0; }
  function leakyRelu(z){ return z>=0?z:0.01*z; }

  function activate(z, fn) {
    switch(fn) {
      case 'sigmoid':    return sig(z);
      case 'relu':       return relu(z);
      case 'tanh':       return tanh2(z);
      case 'step':       return step(z);
      case 'leaky_relu': return leakyRelu(z);
      default:           return sig(z);
    }
  }

  function draw(z, out, xs, ws, act) {
    ctx.clearRect(0, 0, W, H);

    // Draw edges (connections)
    inputY.forEach((iy, i) => {
      const w = ws[i];
      const absW = Math.abs(w);
      const positive = w >= 0;
      const alpha = Math.min(0.2 + absW * 0.4, 0.9);
      const color = positive
        ? `rgba(6,182,212,${alpha})`
        : `rgba(239,68,68,${alpha})`;
      const lineW = 1 + absW * 3;

      ctx.beginPath();
      ctx.moveTo(inX + 28, iy);
      ctx.lineTo(outX - 35, midY);
      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.stroke();

      // Weight label
      const lx = inX + (outX-inX) * 0.4;
      const ly = iy + (midY - iy) * 0.4;
      ctx.save();
      ctx.fillStyle = positive ? '#67E8F9' : '#FCA5A5';
      ctx.font = 'bold 13px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`w${i+1}=${fmt(w,2)}`, lx, ly - 8);
      ctx.restore();
    });

    // Output glow ring based on activation value
    const rgb = out > 0.5 ? '16,185,129' : '239,68,68';
    ctx.beginPath();
    ctx.arc(outX, midY, 36, 0, Math.PI*2);
    ctx.fillStyle = `rgba(${rgb},0.1)`;
    ctx.strokeStyle = `rgba(${rgb},0.8)`;
    ctx.lineWidth = 3;
    ctx.fill(); ctx.stroke();

    // Output neuron
    ctx.beginPath();
    ctx.arc(outX, midY, 28, 0, Math.PI*2);
    const grad = ctx.createRadialGradient(outX, midY, 2, outX, midY, 28);
    grad.addColorStop(0, `rgba(${rgb},0.9)`);
    grad.addColorStop(1, `rgba(${rgb},0.2)`);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px JetBrains Mono';
    ctx.textAlign = 'center';
    ctx.fillText(act.replace('_',' ').slice(0,4).toUpperCase(), outX, midY - 5);
    ctx.fillText(fmt(out,3), outX, midY + 10);

    // Input neurons
    inputY.forEach((iy, i) => {
      const grd = ctx.createRadialGradient(inX,iy,2,inX,iy,25);
      grd.addColorStop(0,'rgba(124,58,237,0.9)');
      grd.addColorStop(1,'rgba(124,58,237,0.2)');
      ctx.beginPath();
      ctx.arc(inX, iy, 25, 0, Math.PI*2);
      ctx.fillStyle = grd;
      ctx.strokeStyle = 'rgba(124,58,237,0.7)';
      ctx.lineWidth = 2;
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px JetBrains Mono';
      ctx.textAlign = 'center';
      ctx.fillText(`x${i+1}`, inX, iy - 6);
      ctx.fillText(fmt(xs[i],2), inX, iy + 8);
    });

    // Bias node at top
    ctx.beginPath();
    ctx.arc(outX - 80, midY - 170, 22, 0, Math.PI*2);
    ctx.fillStyle = 'rgba(245,158,11,0.2)';
    ctx.strokeStyle = 'rgba(245,158,11,0.7)';
    ctx.lineWidth = 2;
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FCD34D';
    ctx.font = 'bold 11px JetBrains Mono';
    ctx.textAlign = 'center';
    const bVal = parseFloat(document.getElementById('pb').value);
    ctx.fillText('b', outX-80, midY-174);
    ctx.fillText(fmt(bVal,2), outX-80, midY-160);

    // Bias edge
    ctx.beginPath();
    ctx.moveTo(outX-80, midY-148);
    ctx.lineTo(outX-35, midY);
    ctx.strokeStyle = 'rgba(245,158,11,0.4)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4,4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // z label on output
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '13px JetBrains Mono';
    ctx.textAlign = 'left';
    ctx.fillText(`z = ${fmt(z,3)}`, outX + 50, midY);
  }

  function percUpdate() {
    const xs  = IDs.map(id  => parseFloat(document.getElementById(id).value));
    const ws  = WIDs.map(id => parseFloat(document.getElementById(id).value));
    const b   = parseFloat(document.getElementById('pb').value);
    const act = document.getElementById('perc-act').value;

    IDs.forEach((id,i)  => document.getElementById(`${id}-val`).textContent  = fmt(xs[i],2));
    WIDs.forEach((id,i) => document.getElementById(`${id.replace('w','w')}-val`).textContent = fmt(ws[i],2));
    document.getElementById('b-val').textContent = fmt(b,2);

    const z   = xs.reduce((s,x,i) => s + ws[i]*x, 0) + b;
    const out = activate(z, act);

    document.getElementById('perc-z').textContent   = fmt(z,4);
    document.getElementById('perc-out').textContent = fmt(out,4);

    draw(z, out, xs, ws, act);

    // Formula
    const fEl = document.getElementById('perc-formula');
    const terms = ws.map((w,i) => `${fmt(w,2)} \\cdot ${fmt(xs[i],2)}`).join(' + ');
    renderKatex(fEl, `z = ${terms} + ${fmt(b,2)} = ${fmt(z,4)}`);
  }

  window.percUpdate = percUpdate;
  percUpdate();

  // Drag on canvas for inputs
  let dragging = null;
  canvas.addEventListener('mousedown', e => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    const my = (e.clientY - rect.top) * (H / rect.height);
    inputY.forEach((iy, i) => {
      if (Math.hypot(mx-inX, my-iy) < 30) dragging = i;
    });
  });
  canvas.addEventListener('mousemove', e => {
    if (dragging === null) return;
    const rect = canvas.getBoundingClientRect();
    const my = (e.clientY - rect.top) * (H / rect.height);
    // Map y position to value [-2, 2]
    const val = fmt(((H/2 + 130) - my) / 130 * 1.2, 2);
    const clamped = Math.max(-2, Math.min(2, val));
    document.getElementById(IDs[dragging]).value = clamped;
    percUpdate();
  });
  canvas.addEventListener('mouseup', () => { dragging = null; });
  canvas.addEventListener('mouseleave', () => { dragging = null; });
}
