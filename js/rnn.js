/* ══════════════════════════════════════════
   RNN LAB — Unrolled Time Step Animation
   ══════════════════════════════════════════ */
function renderRNN(root) {
  const tokens = ['I', 'love', 'deep', 'learning', '!'];
  let hiddenSize = 3;
  let currentStep = -1;
  let h_states = [];
  let animId = null;

  root.innerHTML = `
  <div class="lab-page">
    ${backBtn('RNN — Recurrent Neural Network', '⏩')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:500px;">
        <canvas id="rnn-canvas"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          Press <b style="color:var(--cyan)">Step →</b> to advance through time steps
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>📝 Input Sequence</h4>
          <div style="display:flex;gap:0.4rem;flex-wrap:wrap;" id="rnn-tokens"></div>
        </div>
        <div class="control-card">
          <h4>🎛️ Hidden Size</h4>
          <div class="slider-row">
            <label>h_size <span class="val" id="rnn-hs-val">3</span></label>
            <input type="range" min="1" max="6" value="3" oninput="rnnSetHS(this.value)">
          </div>
        </div>
        <div class="control-card">
          <button class="btn btn-primary" style="width:100%;" onclick="rnnStep()">Step → (t+1)</button>
          <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;" onclick="rnnReset()">↺ Reset</button>
          <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;" onclick="rnnAutoPlay()">▶ Auto Play</button>
        </div>
        <div class="control-card">
          <h4>📐 Formula</h4>
          <div class="formula-box" id="rnn-formula"></div>
        </div>
        <div class="control-card">
          <h4>🔢 Hidden State h_t</h4>
          <div id="rnn-hstate" style="font-family:var(--font-mono);font-size:0.8rem;color:var(--cyan);"></div>
        </div>
      </div>
    </div>
  </div>`;

  const canvas = document.getElementById('rnn-canvas');
  const ctx    = canvas.getContext('2d');
  canvas.width  = canvas.parentElement.clientWidth - 48;
  canvas.height = 420;
  const W = canvas.width, H = canvas.height;

  // Random weight matrices (fixed)
  const T  = tokens.length;
  const Wx = Array.from({length:hiddenSize},()=>Array.from({length:1},()=>(Math.random()-0.5)*2));
  const Wh = Array.from({length:hiddenSize},()=>Array.from({length:hiddenSize},()=>(Math.random()-0.5)*2));
  const bh = Array.from({length:hiddenSize},()=>0);

  function tanh(v){ return Math.tanh(v); }

  function computeNext(x_val, h_prev) {
    return Array.from({length:hiddenSize},(_,i)=>{
      const wx_sum = Wx[i][0]*x_val;
      const wh_sum = h_prev.reduce((s,hv,j)=>s+Wh[i][j]*hv, 0);
      return tanh(wx_sum + wh_sum + bh[i]);
    });
  }

  // Token embeddings (simple: index normalized)
  function tokenEmbed(t){ return t/(T-1)*2-1; }

  function rnnReset() {
    currentStep = -1;
    h_states = [Array(hiddenSize).fill(0)];
    if(animId){ clearTimeout(animId); animId=null; }
    renderTokenBadges();
    draw();
    renderKatex(document.getElementById('rnn-formula'),
      `h_t = \\tanh(W_x x_t + W_h h_{t-1} + b_h)`);
    document.getElementById('rnn-hstate').textContent = 'h_0 = [' + Array(hiddenSize).fill('0').join(', ') + ']';
  }

  function rnnStep() {
    if (currentStep >= T-1) return;
    currentStep++;
    const x = tokenEmbed(currentStep);
    const h_prev = h_states[h_states.length-1];
    const h_new = computeNext(x, h_prev);
    h_states.push(h_new);
    draw();
    document.getElementById('rnn-hstate').textContent =
      `h_${currentStep+1} = [${h_new.map(v=>v.toFixed(3)).join(', ')}]`;
    renderKatex(document.getElementById('rnn-formula'),
      `h_{${currentStep+1}} = \\tanh(W_x \\cdot ${tokenEmbed(currentStep).toFixed(2)} + W_h h_{${currentStep}} + b)`);
  }

  window.rnnStep  = rnnStep;
  window.rnnReset = rnnReset;
  window.rnnAutoPlay = function() {
    rnnReset();
    function tick() {
      if (currentStep < T-1) { rnnStep(); animId = setTimeout(tick, 800); }
    }
    setTimeout(tick, 300);
  };
  window.rnnSetHS = function(v) {
    hiddenSize = parseInt(v);
    document.getElementById('rnn-hs-val').textContent = v;
    rnnReset();
  };

  function renderTokenBadges() {
    document.getElementById('rnn-tokens').innerHTML = tokens.map((t,i)=>`
      <span class="badge ${i<=currentStep?'badge-cyan':'badge-purple'}" 
        style="${i===currentStep?'box-shadow:0 0 12px rgba(6,182,212,0.6);':''}">${t}</span>`).join('');
  }

  function draw() {
    ctx.clearRect(0,0,W,H);
    const nodeR = 28;
    const xStep = W / (T+2);
    const cellY  = H/2;
    const inputY = H*0.82;
    const outputY= H*0.15;

    // Draw each time step
    for (let t=0;t<T;t++) {
      const cx = xStep*(t+1.5);
      const active = t <= currentStep;

      // Input x_t box
      ctx.fillStyle = active ? 'rgba(124,58,237,0.3)' : 'rgba(255,255,255,0.04)';
      ctx.strokeStyle = active ? 'rgba(124,58,237,0.8)' : 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(cx-24, inputY-16, 48, 32, 8);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = active ? '#A78BFA' : 'rgba(255,255,255,0.3)';
      ctx.font = 'bold 11px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(tokens[t], cx, inputY+4);

      // Arrow up to cell
      ctx.beginPath();
      ctx.moveTo(cx, inputY-16);
      ctx.lineTo(cx, cellY+nodeR+2);
      ctx.strokeStyle = active ? 'rgba(124,58,237,0.5)' : 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // RNN cell
      const grd = ctx.createRadialGradient(cx,cellY,2,cx,cellY,nodeR);
      if (active) {
        grd.addColorStop(0,'rgba(6,182,212,0.7)');
        grd.addColorStop(1,'rgba(6,182,212,0.1)');
      } else {
        grd.addColorStop(0,'rgba(255,255,255,0.08)');
        grd.addColorStop(1,'rgba(255,255,255,0.02)');
      }
      ctx.beginPath();
      ctx.arc(cx, cellY, nodeR, 0, Math.PI*2);
      ctx.fillStyle = grd;
      ctx.strokeStyle = active ? 'rgba(6,182,212,0.8)' : 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 2;
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = active ? '#fff' : 'rgba(255,255,255,0.3)';
      ctx.font = 'bold 10px JetBrains Mono';
      ctx.textAlign = 'center';
      ctx.fillText(`h_${t+1}`, cx, cellY-4);
      if (active && h_states[t+1]) {
        ctx.fillStyle = '#67E8F9';
        ctx.font = '8px JetBrains Mono';
        ctx.fillText(h_states[t+1][0].toFixed(2), cx, cellY+10);
      }

      // Arrow to output y_t
      if (active) {
        ctx.beginPath();
        ctx.moveTo(cx, cellY-nodeR);
        ctx.lineTo(cx, outputY+16);
        ctx.strokeStyle = 'rgba(16,185,129,0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = 'rgba(16,185,129,0.2)';
        ctx.strokeStyle = 'rgba(16,185,129,0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cx-20, outputY, 40, 24, 6);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#6EE7B7';
        ctx.font = '9px JetBrains Mono';
        ctx.textAlign = 'center';
        ctx.fillText('y_'+t, cx, outputY+15);
      }

      // Horizontal recurrent arrow
      if (t < T-1) {
        const nx = xStep*(t+2.5);
        ctx.beginPath();
        ctx.moveTo(cx+nodeR, cellY);
        ctx.lineTo(nx-nodeR, cellY);
        ctx.strokeStyle = active && t<currentStep
          ? 'rgba(245,158,11,0.8)' : 'rgba(255,255,255,0.08)';
        ctx.lineWidth = active && t<currentStep ? 2.5 : 1;
        ctx.setLineDash(active && t<currentStep ? [] : [4,4]);
        ctx.stroke();
        ctx.setLineDash([]);
        // Arrowhead
        if (active && t<currentStep) {
          ctx.beginPath();
          ctx.moveTo(nx-nodeR, cellY);
          ctx.lineTo(nx-nodeR-8, cellY-5);
          ctx.lineTo(nx-nodeR-8, cellY+5);
          ctx.fillStyle = 'rgba(245,158,11,0.8)';
          ctx.fill();
        }
      }
    }

    // Labels
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '11px Inter';
    ctx.textAlign = 'left';
    ctx.fillText('Input xₜ', 10, inputY+4);
    ctx.fillText('y (output)', 10, outputY+15);
    ctx.fillText('h (hidden)', 10, cellY+4);

    renderTokenBadges();
  }

  rnnReset();
}
