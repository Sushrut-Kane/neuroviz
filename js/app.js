/* ── app.js — Global lab router ── */

// ── Canvas roundRect polyfill (for older Chromium) ──
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
    if (w < 2*r) r = w/2;
    if (h < 2*r) r = h/2;
    this.beginPath();
    this.moveTo(x+r, y);
    this.arcTo(x+w, y, x+w, y+h, r);
    this.arcTo(x+w, y+h, x, y+h, r);
    this.arcTo(x, y+h, x, y, r);
    this.arcTo(x, y, x+w, y, r);
    this.closePath();
    return this;
  };
}

let currentLab = null;

function openLab(labId) {
  currentLab = labId;
  const container = document.getElementById('lab-container');
  const content   = document.getElementById('lab-content');
  content.innerHTML = '';
  container.classList.add('active');
  document.body.style.overflow = 'hidden';

  const labs = {
    perceptron:    renderPerceptron,
    ann:           renderANN,
    cnn:           renderCNN,
    rnn:           renderRNN,
    lstm:          renderLSTM,
    gru:           renderGRU,
    activation:    renderActivation,
    optimizer:     renderOptimizer,
    fitting:       renderFitting,
    svm:           renderSVM,
    kmeans:        renderKMeans,
    backprop:      renderBackprop,
    transformer:   renderTransformer,
    autoencoder:   renderAutoencoder,
    dropout:       renderDropout,
    loss:          renderLoss,
    pca:           renderPCA,
    rf:            renderRF,
    regularization:renderRegularization,
    gan:           renderGAN,
  };

  if (labs[labId]) labs[labId](content);
}

function closeLab() {
  const container = document.getElementById('lab-container');
  container.classList.remove('active');
  document.body.style.overflow = '';
  if (currentLab) stopLab(currentLab);
  currentLab = null;
}

function showHome() {
  closeLab();
}

function stopLab(id) {
  // Each lab can register a cleanup fn
  if (window.__labCleanup) { window.__labCleanup(); window.__labCleanup = null; }
}

// Escape key to close
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLab(); });

/* ── Tooltip helper ── */
function showTip(x, y, text) {
  const t = document.getElementById('tooltip');
  t.style.display = 'block';
  t.style.left = (x + 12) + 'px';
  t.style.top  = (y - 10) + 'px';
  t.textContent = text;
}
function hideTip() { document.getElementById('tooltip').style.display = 'none'; }

/* ── KaTeX helper ── */
function renderKatex(el, latex) {
  try {
    if (window.katex) katex.render(latex, el, { throwOnError: false, displayMode: true });
    else el.textContent = latex;
  } catch(e) { el.textContent = latex; }
}

/* ── Number formatting ── */
function fmt(n, d = 4) { return parseFloat(n.toFixed(d)); }

/* ── Color helpers ── */
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return {r,g,b};
}
function lerpColor(a, b, t) {
  const ca = hexToRgb(a), cb = hexToRgb(b);
  return `rgb(${Math.round(ca.r+(cb.r-ca.r)*t)},${Math.round(ca.g+(cb.g-ca.g)*t)},${Math.round(ca.b+(cb.b-ca.b)*t)})`;
}

/* ── Standard back button HTML ── */
function backBtn(title, icon='') {
  return `<div class="lab-header">
    <button class="back-btn" onclick="closeLab()">← Back</button>
    <div style="display:flex;align-items:center;gap:0.75rem;">
      <span style="font-size:1.8rem;">${icon}</span>
      <h2 style="margin:0">${title}</h2>
    </div>
  </div>`;
}
