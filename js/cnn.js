/* ══════════════════════════════════════════
   CNN LAB — Draggable Kernel Convolution
   ══════════════════════════════════════════ */
function renderCNN(root) {
  const GRID = 8, KERNEL = 3;
  let kernelX = 0, kernelY = 0;
  let draggingKernel = false;
  let dragOffset = {x:0,y:0};

  // Sample image (8x8 edge pattern)
  const imageData = [
    [0,0,0,0,0,0,0,0],
    [0,1,1,1,1,1,1,0],
    [0,1,0,0,0,0,1,0],
    [0,1,0,0,0,0,1,0],
    [0,1,0,0,0,0,1,0],
    [0,1,0,0,0,0,1,0],
    [0,1,1,1,1,1,1,0],
    [0,0,0,0,0,0,0,0],
  ];

  // Kernels
  const kernels = {
    edge: [[-1,-1,-1],[-1,8,-1],[-1,-1,-1]],
    blur: [[1/9,1/9,1/9],[1/9,1/9,1/9],[1/9,1/9,1/9]],
    sharpen: [[0,-1,0],[-1,5,-1],[0,-1,0]],
    sobel: [[-1,0,1],[-2,0,2],[-1,0,1]],
  };
  let curKernelKey = 'edge';
  let kernel = kernels[curKernelKey];

  root.innerHTML = `
  <div class="lab-page">
    ${backBtn('CNN — Convolutional Neural Network', '🖼️')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:560px;">
        <canvas id="cnn-canvas"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          🖱️ Drag the <b style="color:var(--amber)">yellow kernel</b> across the image. Feature map updates live.
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>🎛️ Kernel Type</h4>
          <select id="cnn-kernel" onchange="cnnSetKernel(this.value)">
            <option value="edge">Edge Detection</option>
            <option value="blur">Blur</option>
            <option value="sharpen">Sharpen</option>
            <option value="sobel">Sobel X</option>
          </select>
        </div>
        <div class="control-card">
          <h4>🔲 Kernel Values</h4>
          <div id="kernel-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;"></div>
        </div>
        <div class="control-card">
          <h4>📐 Convolution Formula</h4>
          <div class="formula-box" id="cnn-formula"></div>
        </div>
        <div class="control-card">
          <h4>📊 Computation</h4>
          <div id="cnn-steps" style="font-family:var(--font-mono);font-size:0.72rem;color:var(--text-secondary);line-height:1.8;"></div>
        </div>
        <div class="output-display">
          <div class="output-label">Feature Map Value at (${kernelX},${kernelY})</div>
          <div class="output-val" id="cnn-out" style="font-size:2rem;">—</div>
        </div>
      </div>
    </div>
  </div>`;

  const canvas = document.getElementById('cnn-canvas');
  const ctx    = canvas.getContext('2d');
  canvas.width  = canvas.parentElement.clientWidth - 48;
  canvas.height = 500;
  const W = canvas.width, H = canvas.height;

  const CELL = Math.min(40, Math.floor((W * 0.4) / GRID));
  const imgOx = 30, imgOy = 80;
  const fmSize = GRID - KERNEL + 1;
  const fmOx = imgOx + GRID*CELL + 80;
  const fmOy = 80;
  const fmCell = CELL;

  // Build feature map
  function computeFeatureMap() {
    const fm = [];
    for (let r=0;r<fmSize;r++) {
      fm.push([]);
      for (let c=0;c<fmSize;c++) {
        let val=0;
        for (let kr=0;kr<KERNEL;kr++)
          for (let kc=0;kc<KERNEL;kc++)
            val += imageData[r+kr][c+kc] * kernel[kr][kc];
        fm[r].push(val);
      }
    }
    return fm;
  }

  function clamp01(v, min, max) { return (v-min)/(max-min+1e-8); }

  function draw() {
    ctx.clearRect(0,0,W,H);

    const fm = computeFeatureMap();
    const fmFlat = fm.flat();
    const fmMin = Math.min(...fmFlat), fmMax = Math.max(...fmFlat);

    // ── Input image ──
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(imgOx-4, imgOy-4, GRID*CELL+8, GRID*CELL+8);
    ctx.strokeRect(imgOx-4, imgOy-4, GRID*CELL+8, GRID*CELL+8);

    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '12px Inter';
    ctx.textAlign = 'center';
    ctx.fillText('Input Image (8×8)', imgOx + GRID*CELL/2, imgOy - 12);

    for (let r=0;r<GRID;r++) {
      for (let c=0;c<GRID;c++) {
        const v = imageData[r][c];
        ctx.fillStyle = v>0 ? 'rgba(124,58,237,0.85)' : 'rgba(5,8,22,0.6)';
        ctx.fillRect(imgOx+c*CELL, imgOy+r*CELL, CELL-1, CELL-1);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '10px JetBrains Mono';
        ctx.textAlign = 'center';
        ctx.fillText(v, imgOx+c*CELL+CELL/2, imgOy+r*CELL+CELL/2+4);
      }
    }

    // Kernel overlay on image
    const kx = Math.min(kernelX, fmSize-1);
    const ky = Math.min(kernelY, fmSize-1);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 3;
    ctx.strokeRect(imgOx+kx*CELL, imgOy+ky*CELL, KERNEL*CELL, KERNEL*CELL);
    ctx.fillStyle = 'rgba(245,158,11,0.12)';
    ctx.fillRect(imgOx+kx*CELL, imgOy+ky*CELL, KERNEL*CELL, KERNEL*CELL);

    // Draw kernel weights inside overlay
    for (let kr=0;kr<KERNEL;kr++) {
      for (let kc=0;kc<KERNEL;kc++) {
        ctx.fillStyle = '#FCD34D';
        ctx.font = 'bold 9px JetBrains Mono';
        ctx.textAlign = 'center';
        ctx.fillText(kernel[kr][kc].toFixed(0),
          imgOx+(kx+kc)*CELL+CELL/2, imgOy+(ky+kr)*CELL+CELL/2+4);
      }
    }

    // ── Arrow ──
    ctx.strokeStyle = 'rgba(6,182,212,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(imgOx+GRID*CELL+8, imgOy+GRID*CELL/2);
    ctx.lineTo(fmOx-8, fmOy+fmSize*fmCell/2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(6,182,212,0.5)';
    ctx.font = '11px Inter';
    ctx.textAlign = 'center';
    ctx.fillText('Conv', imgOx+GRID*CELL+40, imgOy+GRID*CELL/2-10);

    // ── Feature Map ──
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '12px Inter';
    ctx.textAlign = 'center';
    ctx.fillText('Feature Map (6×6)', fmOx+fmSize*fmCell/2, fmOy-12);

    for (let r=0;r<fmSize;r++) {
      for (let c=0;c<fmSize;c++) {
        const v    = fm[r][c];
        const norm = clamp01(v, fmMin, fmMax);
        const isActive = r===ky && c===kx;

        // Color: positive=cyan, negative=red
        const col = v>0
          ? `rgba(6,182,212,${0.2+norm*0.6})`
          : `rgba(239,68,68,${0.2+(1-norm)*0.5})`;

        ctx.fillStyle = isActive ? 'rgba(245,158,11,0.6)' : col;
        ctx.fillRect(fmOx+c*fmCell, fmOy+r*fmCell, fmCell-2, fmCell-2);
        if (isActive) {
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2;
          ctx.strokeRect(fmOx+c*fmCell, fmOy+r*fmCell, fmCell-2, fmCell-2);
        }
        ctx.fillStyle = '#fff';
        ctx.font = '9px JetBrains Mono';
        ctx.textAlign = 'center';
        ctx.fillText(v.toFixed(1), fmOx+c*fmCell+fmCell/2, fmOy+r*fmCell+fmCell/2+4);
      }
    }

    // Output value
    const outVal = fm[ky][kx];
    document.getElementById('cnn-out').textContent = outVal.toFixed(3);
    document.querySelector('.output-label').textContent = `Feature Map at (${kx},${ky})`;

    // Steps
    let steps = '';
    for (let kr=0;kr<KERNEL;kr++)
      for (let kc=0;kc<KERNEL;kc++)
        steps += `${imageData[ky+kr][kx+kc]}×${kernel[kr][kc].toFixed(2)} + `;
    steps = steps.slice(0,-3) + ` = ${outVal.toFixed(3)}`;
    document.getElementById('cnn-steps').textContent = steps;

    // Formula
    renderKatex(document.getElementById('cnn-formula'),
      `(I * K)[i,j] = \\sum_{m}\\sum_{n} I[i+m,j+n]\\cdot K[m,n]`);
  }

  // Kernel grid editor
  function buildKernelGrid() {
    const el = document.getElementById('kernel-grid');
    el.innerHTML = kernel.flat().map((v,i) => `
      <input type="number" value="${v}" step="0.1"
        style="width:100%;text-align:center;background:var(--bg-secondary);border:1px solid var(--border);color:var(--cyan);border-radius:4px;padding:4px;"
        onchange="cnnEditKernel(${i}, this.value)"> `).join('');
  }

  window.cnnEditKernel = function(idx, val) {
    const r = Math.floor(idx/3), c = idx%3;
    kernel[r][c] = parseFloat(val)||0;
    draw();
  };
  window.cnnSetKernel = function(key) {
    curKernelKey = key;
    kernel = JSON.parse(JSON.stringify(kernels[key]));
    buildKernelGrid();
    draw();
  };

  // Drag kernel on canvas
  function getKernelRect() {
    return {
      x: imgOx + kernelX*CELL,
      y: imgOy + kernelY*CELL,
      w: KERNEL*CELL, h: KERNEL*CELL
    };
  }

  canvas.addEventListener('mousedown', e => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX-rect.left)*(W/rect.width);
    const my = (e.clientY-rect.top)*(canvas.height/rect.height);
    const kr = getKernelRect();
    if (mx>kr.x && mx<kr.x+kr.w && my>kr.y && my<kr.y+kr.h) {
      draggingKernel = true;
      dragOffset = {x: mx-kr.x, y: my-kr.y};
    }
  });
  canvas.addEventListener('mousemove', e => {
    if (!draggingKernel) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX-rect.left)*(W/rect.width);
    const my = (e.clientY-rect.top)*(canvas.height/rect.height);
    const newX = Math.round((mx-dragOffset.x-imgOx)/CELL);
    const newY = Math.round((my-dragOffset.y-imgOy)/CELL);
    kernelX = Math.max(0, Math.min(fmSize-1, newX));
    kernelY = Math.max(0, Math.min(fmSize-1, newY));
    draw();
  });
  canvas.addEventListener('mouseup', () => { draggingKernel = false; });
  canvas.addEventListener('mouseleave', () => { draggingKernel = false; });

  buildKernelGrid();
  draw();
}
