/* ══════════════════════════════════════════
   AUTOENCODER LAB
   ══════════════════════════════════════════ */
function renderAutoencoder(root) {
  let latentDim=2, noiseLvl=0;
  const inputDim=8;

  root.innerHTML=`
  <div class="lab-page">
    ${backBtn('Autoencoder — Encode & Reconstruct', '🗜️')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:540px;">
        <canvas id="ae-canvas"></canvas>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <h4>🗜️ Latent Dimension</h4>
          <div class="slider-row">
            <label>Size <span class="val" id="ae-lat-val">2</span></label>
            <input type="range" id="ae-lat" min="1" max="6" step="1" value="2" oninput="aeUpdate()">
          </div>
        </div>
        <div class="control-card">
          <h4>🎲 Input Pattern</h4>
          <select id="ae-pat" onchange="aeUpdate()">
            <option value="wave">Sine Wave</option>
            <option value="step">Step</option>
            <option value="ramp">Ramp</option>
            <option value="random">Random</option>
          </select>
        </div>
        <div class="control-card">
          <h4>📳 Add Noise</h4>
          <div class="slider-row">
            <label>σ <span class="val" id="ae-noise-val">0.00</span></label>
            <input type="range" id="ae-noise" min="0" max="0.5" step="0.01" value="0" oninput="aeUpdate()">
          </div>
        </div>
        <div class="control-card">
          <h4>📐 Architecture</h4>
          <div class="formula-box" id="ae-formula"></div>
        </div>
        <div class="control-card">
          <h4>📉 Reconstruction Loss</h4>
          <div class="output-val" id="ae-loss" style="font-family:var(--font-mono);color:var(--green);"></div>
        </div>
        <div class="control-card">
          <h4>💡 Key Insight</h4>
          <p style="font-size:0.82rem;">The bottleneck forces the network to learn a <b style="color:var(--cyan)">compressed representation</b>. Smaller latent dim = more compression = more information loss.</p>
        </div>
      </div>
    </div>
  </div>`;

  const canvas=document.getElementById('ae-canvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.parentElement.clientWidth-48;
  canvas.height=460;
  const W=canvas.width,H=canvas.height;

  function sig(z){return 1/(1+Math.exp(-z));}

  function getInput(){
    const pat=document.getElementById('ae-pat').value;
    const noise=parseFloat(document.getElementById('ae-noise').value);
    const arr=Array.from({length:inputDim},(_,i)=>{
      let v=0;
      if(pat==='wave') v=0.5+0.5*Math.sin(2*Math.PI*i/inputDim);
      else if(pat==='step') v=i<inputDim/2?0.9:0.1;
      else if(pat==='ramp') v=i/(inputDim-1);
      else v=Math.random();
      return Math.max(0,Math.min(1,v+(Math.random()-0.5)*2*noise));
    });
    return arr;
  }

  function encode(x,latentDim_){
    // Simulated encoder: reduce via linear projection
    const enc=Array.from({length:latentDim_},(_,k)=>{
      const sum=x.reduce((s,v,i)=>s+v*Math.sin((k+1)*(i+1)*0.4),0)/x.length;
      return sig(sum*3);
    });
    return enc;
  }

  function decode(z,latentDim_){
    // Simulated decoder
    return Array.from({length:inputDim},(_,i)=>{
      const sum=z.reduce((s,v,k)=>s+v*Math.sin((k+1)*(i+1)*0.4),0)/latentDim_;
      return sig(sum*3);
    });
  }

  function aeUpdate(){
    latentDim=parseInt(document.getElementById('ae-lat').value);
    document.getElementById('ae-lat-val').textContent=latentDim;
    document.getElementById('ae-noise-val').textContent=parseFloat(document.getElementById('ae-noise').value).toFixed(2);

    const x=getInput();
    const z=encode(x,latentDim);
    const recon=decode(z,latentDim);
    const loss=x.reduce((s,v,i)=>s+(v-recon[i])**2,0)/x.length;

    document.getElementById('ae-loss').textContent=`MSE = ${loss.toFixed(4)}`;
    renderKatex(document.getElementById('ae-formula'),
      `${inputDim} \\to ${Math.ceil(inputDim/2)} \\to ${latentDim} \\to ${Math.ceil(inputDim/2)} \\to ${inputDim}`);

    draw(x,z,recon);
  }

  function draw(x,z,recon){
    ctx.clearRect(0,0,W,H);
    const barW=30,gap=6;
    const blockW=(inputDim)*(barW+gap);

    // Input block
    const inOx=(W/2-blockW/2)-200,inOy=H*0.15;
    drawBarBlock(ctx,'Input x',x,'#7C3AED',inOx,inOy,barW,H*0.6);

    // Latent block
    const latBarW=40,latH=40;
    const latOx=W/2-(latentDim*(latBarW+gap))/2, latOy=H/2-latentDim*latH/2;
    ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='12px Inter';ctx.textAlign='center';
    ctx.fillText(`Latent z (dim=${latentDim})`,W/2,latOy-14);

    z.forEach((v,k)=>{
      ctx.fillStyle=`rgba(16,185,129,${0.2+v*0.7})`;
      ctx.strokeStyle='rgba(16,185,129,0.7)';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.roundRect(latOx+k*(latBarW+gap),latOy,latBarW,latH,6);
      ctx.fill();ctx.stroke();
      ctx.fillStyle='#6EE7B7';ctx.font='10px JetBrains Mono';ctx.textAlign='center';
      ctx.fillText(v.toFixed(2),latOx+k*(latBarW+gap)+latBarW/2,latOy+latH/2+4);
    });

    // Recon block
    const reOx=(W/2+blockW/2-blockW)+200, reOy=H*0.15;
    drawBarBlock(ctx,'Reconstructed x̂',recon,'#06B6D4',reOx,reOy,barW,H*0.6);

    // Encoder arrow
    ctx.strokeStyle='rgba(124,58,237,0.5)';ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(inOx+blockW+10,H/2);
    ctx.lineTo(latOx-10,H/2);
    ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,0.4)';ctx.font='11px Inter';ctx.textAlign='center';
    ctx.fillText('Encoder',inOx+blockW+( latOx-inOx-blockW)/2,H/2-10);

    // Decoder arrow
    ctx.strokeStyle='rgba(6,182,212,0.5)';ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(latOx+latentDim*(latBarW+gap)+10,H/2);
    ctx.lineTo(reOx-10,H/2);
    ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,0.4)';ctx.textAlign='center';
    ctx.fillText('Decoder',latOx+latentDim*(latBarW+gap)+10+ (reOx-latOx-latentDim*(latBarW+gap)-10)/2,H/2-10);
  }

  function drawBarBlock(ctx_,label,vals,color,ox,oy,barW_,maxH_){
    const maxBarH=maxH_*0.7;
    ctx_.fillStyle='rgba(255,255,255,0.3)';ctx_.font='12px Inter';ctx_.textAlign='center';
    const totalW=vals.length*(barW_+6);
    ctx_.fillText(label,ox+totalW/2,oy-14);

    vals.forEach((v,i)=>{
      const barH=v*maxBarH;
      const bx=ox+i*(barW_+6);
      const by=oy+maxH_-barH;
      ctx_.fillStyle=color+'33';
      ctx_.fillRect(bx,oy,barW_,maxH_);
      ctx_.fillStyle=color+'cc';
      ctx_.fillRect(bx,by,barW_,barH);
      ctx_.strokeStyle=color;ctx_.lineWidth=1.5;
      ctx_.strokeRect(bx,oy,barW_,maxH_);
      ctx_.fillStyle='rgba(255,255,255,0.7)';ctx_.font='9px JetBrains Mono';
      ctx_.textAlign='center';ctx_.fillText(v.toFixed(1),bx+barW_/2,by-4);
    });
  }

  window.aeUpdate=aeUpdate;
  aeUpdate();
}
