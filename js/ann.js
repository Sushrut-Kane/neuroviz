/* ══════════════════════════════════════════
   ANN LAB — Multi-Layer Interactive
   ══════════════════════════════════════════ */
function renderANN(root) {
  let layers = [3, 4, 4, 2];
  let biases = true;
  let animating = false;
  let animFrame = null;
  let pulses = [];

  root.innerHTML = `
  <div class="lab-page">
    ${backBtn('ANN — Multi-Layer Network', '🔗')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:520px;">
        <canvas id="ann-canvas"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          🖱️ Click a neuron to see its computation. Use controls to change architecture.
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>🏗️ Architecture</h4>
          <div id="layer-controls"></div>
          <div style="display:flex;gap:0.5rem;margin-top:0.75rem;">
            <button class="btn btn-ghost btn-sm" onclick="annAddLayer()">+ Layer</button>
            <button class="btn btn-ghost btn-sm" onclick="annRemoveLayer()">- Layer</button>
          </div>
        </div>
        <div class="control-card">
          <h4>⚡ Activation</h4>
          <select id="ann-act" onchange="annDraw()">
            <option value="relu" selected>ReLU</option>
            <option value="sigmoid">Sigmoid</option>
            <option value="tanh">Tanh</option>
          </select>
        </div>
        <div class="control-card">
          <button class="btn btn-primary" style="width:100%;" onclick="annAnimate()">▶ Animate Forward Pass</button>
          <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;" onclick="annBackprop()">↩ Show Backprop</button>
        </div>
        <div class="control-card">
          <h4>📐 Selected Neuron</h4>
          <div class="formula-box" id="ann-formula" style="font-size:0.75rem;">Click a neuron</div>
        </div>
        <div class="output-display">
          <div class="output-label">Network Output</div>
          <div class="output-val" id="ann-out" style="font-size:1.4rem;">—</div>
        </div>
      </div>
    </div>
  </div>`;

  const canvas = document.getElementById('ann-canvas');
  const ctx    = canvas.getContext('2d');

  function resize() {
    canvas.width  = canvas.parentElement.clientWidth - 48;
    canvas.height = 450;
  }
  resize();

  // Random weight matrix
  let weights = [];
  function initWeights() {
    weights = [];
    for (let l = 0; l < layers.length-1; l++) {
      const m = [];
      for (let i = 0; i < layers[l+1]; i++) {
        const row = [];
        for (let j = 0; j < layers[l]; j++) {
          row.push((Math.random()-0.5)*2);
        }
        m.push(row);
      }
      weights.push(m);
    }
  }
  initWeights();

  // Forward pass
  function forwardPass(input) {
    let acts = [input];
    let act = document.getElementById('ann-act').value;
    let cur = input;
    for (let l = 0; l < weights.length; l++) {
      const next = weights[l].map(row => {
        const z = row.reduce((s,w,j)=>s+w*cur[j], 0);
        if (act==='relu')    return Math.max(0,z);
        if (act==='sigmoid') return 1/(1+Math.exp(-z));
        return Math.tanh(z);
      });
      cur = next;
      acts.push(next);
    }
    return acts;
  }

  let activation_values = null;
  let selectedNeuron = null;

  function annDraw(highlight = null, backMode = false) {
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0,0,W,H);
    const nl = layers.length;
    const xStep = W / (nl + 1);
    const nodeR = 20;

    // Compute positions
    const positions = layers.map((count, li) => {
      const x = xStep * (li + 1);
      const yStep = H / (count + 1);
      return Array.from({length: count}, (_, ni) => ({x, y: yStep*(ni+1)}));
    });

    // Generate input
    const input = Array.from({length: layers[0]}, () => Math.random());
    const acts  = forwardPass(input);
    activation_values = acts;

    // Draw edges
    for (let l = 0; l < nl-1; l++) {
      positions[l].forEach((from, fi) => {
        positions[l+1].forEach((to, ti) => {
          const w = weights[l][ti][fi];
          const alpha = Math.min(0.1 + Math.abs(w)*0.25, 0.7);
          const col = backMode
            ? `rgba(239,68,68,${alpha})`
            : w>0 ? `rgba(6,182,212,${alpha})` : `rgba(239,68,68,${alpha})`;
          ctx.beginPath();
          ctx.moveTo(from.x+nodeR, from.y);
          ctx.lineTo(to.x-nodeR, to.y);
          ctx.strokeStyle = col;
          ctx.lineWidth = 0.8 + Math.abs(w)*1.2;
          ctx.stroke();
        });
      });
    }

    // Draw pulses
    pulses.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI*2);
      ctx.fillStyle = `rgba(16,185,129,${p.alpha})`;
      ctx.shadowColor = '#10B981';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    // Draw neurons
    positions.forEach((row, li) => {
      row.forEach((pos, ni) => {
        const val   = acts[li] ? acts[li][ni] : 0.5;
        const isSel = selectedNeuron && selectedNeuron[0]===li && selectedNeuron[1]===ni;
        const isHL  = highlight && highlight[0]===li && highlight[1]===ni;

        // Glow
        if (isSel || isHL) {
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, nodeR+8, 0, Math.PI*2);
          ctx.fillStyle = 'rgba(245,158,11,0.2)';
          ctx.fill();
        }

        // Gradient fill based on activation
        const g = ctx.createRadialGradient(pos.x,pos.y,2,pos.x,pos.y,nodeR);
        const hue = li===0?270:(li===nl-1?160:190);
        g.addColorStop(0, `hsla(${hue},70%,70%,${0.4+val*0.5})`);
        g.addColorStop(1, `hsla(${hue},70%,40%,0.2)`);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, nodeR, 0, Math.PI*2);
        ctx.fillStyle = g;
        ctx.strokeStyle = isSel ? '#F59E0B' : `hsla(${hue},70%,60%,0.7)`;
        ctx.lineWidth = isSel ? 2.5 : 1.5;
        ctx.fill(); ctx.stroke();

        // Value text
        ctx.fillStyle = '#fff';
        ctx.font = '9px JetBrains Mono';
        ctx.textAlign = 'center';
        ctx.fillText(val.toFixed(2), pos.x, pos.y+3);
      });
    });

    // Layer labels
    ['Input','Hidden 1','Hidden 2','Output'].slice(0, nl).forEach((label,li) => {
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '11px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(label, xStep*(li+1), H-12);
    });

    // Output display
    const outVals = acts[acts.length-1];
    document.getElementById('ann-out').textContent =
      outVals ? outVals.map(v=>v.toFixed(3)).join(' | ') : '—';
  }

  function buildLayerControls() {
    const el = document.getElementById('layer-controls');
    el.innerHTML = layers.map((n, i) => `
      <div class="slider-row">
        <label>${i===0?'Input':i===layers.length-1?'Output':`Hidden ${i}`} Layer
          <span class="val">${n} neurons</span>
        </label>
        <input type="range" min="1" max="8" value="${n}"
          oninput="annSetLayer(${i}, this.value)">
      </div>`).join('');
  }

  window.annSetLayer = function(i, v) {
    layers[i] = parseInt(v);
    initWeights();
    buildLayerControls();
    annDraw();
  };
  window.annAddLayer = function() {
    if (layers.length < 7) { layers.splice(layers.length-1,0,4); initWeights(); buildLayerControls(); annDraw(); }
  };
  window.annRemoveLayer = function() {
    if (layers.length > 2) { layers.splice(layers.length-2,1); initWeights(); buildLayerControls(); annDraw(); }
  };

  window.annAnimate = function() {
    if (animating) return;
    animating = true;
    pulses = [];
    const nl = layers.length;
    const W = canvas.width, H = canvas.height;
    const xStep = W/(nl+1);

    let l = 0, t = 0;
    function step() {
      const from_x = xStep*(l+1);
      const to_x   = xStep*(l+2);
      // Add pulses
      if (t===0 && l<nl-1) {
        const fromCount = layers[l];
        const toCount   = layers[l+1];
        for (let f=0;f<fromCount;f++) {
          for (let ti=0;ti<toCount;ti++) {
            pulses.push({
              x: from_x, y: H/(fromCount+1)*(f+1),
              tx: to_x,  ty: H/(toCount+1)*(ti+1),
              prog: 0, alpha: 1
            });
          }
        }
      }
      pulses.forEach(p => {
        p.prog = Math.min(1, p.prog + 0.04);
        p.x = p.x + (p.tx-p.x)*0.04;
        p.y = p.y + (p.ty-p.y)*0.04;
        p.alpha = 1 - p.prog;
      });
      pulses = pulses.filter(p=>p.alpha>0.05);
      annDraw();
      t++;
      if (t > 30) { t=0; l++; }
      if (l >= nl-1) { animating=false; pulses=[]; annDraw(); return; }
      animFrame = requestAnimationFrame(step);
    }
    step();
  };

  window.annBackprop = function() {
    annDraw(null, true);
    const fEl = document.getElementById('ann-formula');
    renderKatex(fEl, '\\frac{\\partial L}{\\partial w} = \\delta \\cdot a^{(l-1)}');
  };

  // Click neuron
  canvas.addEventListener('click', e => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX-rect.left)*(canvas.width/rect.width);
    const my = (e.clientY-rect.top)*(canvas.height/rect.height);
    const W2=canvas.width,H2=canvas.height;
    const xStep=W2/(layers.length+1);
    layers.forEach((count,li)=>{
      const yStep=H2/(count+1);
      for(let ni=0;ni<count;ni++){
        const px=xStep*(li+1), py=yStep*(ni+1);
        if(Math.hypot(mx-px,my-py)<22){
          selectedNeuron=[li,ni];
          const val=activation_values&&activation_values[li]?activation_values[li][ni]:0;
          const fEl=document.getElementById('ann-formula');
          renderKatex(fEl,`a_{${ni}}^{(${li})} = \\text{act}\\left(\\sum_j w_{${ni}j}^{(${li})} a_j^{(${li-1})}\\right) = ${val.toFixed(4)}`);
          annDraw();
        }
      }
    });
  });

  buildLayerControls();
  annDraw();
}
