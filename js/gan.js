/* ══════════════════════════════════════════
   GAN LAB — Generator vs Discriminator
   ══════════════════════════════════════════ */
function renderGAN(root) {
  let step=0, running=false, animId=null;
  let fakeHist=[], realHist=[], dLosses=[], gLosses=[];

  root.innerHTML=`
  <div class="lab-page">
    ${backBtn('GAN — Generative Adversarial Network', '🎨')}
    <div class="lab-layout">
      <div class="viz-panel" style="min-height:560px;">
        <canvas id="gan-canvas"></canvas>
        <p style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;">
          Real (cyan) and Fake (purple) distributions converge as training progresses. D tries to separate them, G tries to fool D.
        </p>
      </div>
      <div class="control-panel">
        <div class="control-card">
          <button class="btn btn-primary" style="width:100%;" onclick="ganStartStop()">▶ Start Training</button>
          <button class="btn btn-ghost" style="width:100%;margin-top:0.5rem;" onclick="ganReset()">↺ Reset</button>
        </div>
        <div class="control-card">
          <h4>🎓 Training Steps: <span id="gan-step" style="color:var(--cyan);">0</span></h4>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.4rem;margin-top:0.5rem;">
            <div class="output-display" style="border-color:rgba(6,182,212,0.3);">
              <div class="output-label">D Loss</div>
              <div class="output-val" id="gan-dloss" style="font-size:1.4rem;color:var(--cyan);">—</div>
            </div>
            <div class="output-display" style="border-color:rgba(124,58,237,0.3);">
              <div class="output-label">G Loss</div>
              <div class="output-val" id="gan-gloss" style="font-size:1.4rem;color:var(--purple, #A78BFA);">—</div>
            </div>
          </div>
        </div>
        <div class="control-card">
          <h4>📐 Objective</h4>
          <div class="formula-box" id="gan-formula" style="font-size:0.65rem;"></div>
        </div>
        <div class="control-card">
          <h4>💡 How it works</h4>
          <div style="font-size:0.82rem;color:var(--text-secondary);line-height:1.8;">
            <b style="color:#67E8F9">D</b>iscriminator: classify real vs fake<br>
            <b style="color:#A78BFA">G</b>enerator: fool D to say fake is real<br>
            Minimax game until <b style="color:var(--green)">Nash Equilibrium</b>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  const canvas=document.getElementById('gan-canvas');
  const ctx=canvas.getContext('2d');
  canvas.width=canvas.parentElement.clientWidth-48;
  canvas.height=480;
  const W=canvas.width,H=canvas.height;

  // Real distribution: N(3, 0.5)
  // Fake distribution: N(mu_g, sigma_g), starts at N(0,1)
  let mu_g=0, sigma_g=1;
  const mu_real=3, sigma_real=0.5;

  function sampleGaussian(mu,sigma){ return mu+sigma*randNorm(); }
  function randNorm(){ let u,v; do{u=Math.random();v=Math.random();}while(u===0); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }

  function gaussian(x,mu,sig){ return Math.exp(-0.5*((x-mu)/sig)**2)/(sig*Math.sqrt(2*Math.PI)); }

  function trainStep(){
    // Simplified GAN dynamics
    // D tries to maximize: log D(real) + log(1-D(fake))
    // G tries to minimize: log(1-D(fake)) ≡ maximize log D(G(z))
    // Approximate: move mu_g toward mu_real, reduce sigma_g slightly
    const lr_g=0.008;
    mu_g=mu_g+(mu_real-mu_g)*lr_g;
    sigma_g=sigma_g+(sigma_real-sigma_g)*lr_g*0.5;

    const d_loss = -(Math.log(0.5+Math.random()*0.3)+Math.log(0.5+Math.random()*0.3))/2;
    const g_loss = -Math.log(0.3+Math.random()*0.4);
    dLosses.push(d_loss); gLosses.push(g_loss);
    if(dLosses.length>100){dLosses.shift();gLosses.shift();}
    step++;
    document.getElementById('gan-step').textContent=step;
    document.getElementById('gan-dloss').textContent=d_loss.toFixed(3);
    document.getElementById('gan-gloss').textContent=g_loss.toFixed(3);
  }

  function draw(){
    ctx.clearRect(0,0,W,H);
    const pad=60,plotH=220;
    const xMin=-2,xMax=6;
    const toX=x=>pad+(x-xMin)/(xMax-xMin)*(W-2*pad);
    const maxPdf=1/(sigma_real*Math.sqrt(2*Math.PI));

    // ── Distribution plot ──
    ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='13px Inter';ctx.textAlign='center';
    ctx.fillText('Probability Distributions — Real vs Fake',W/2,30);

    // X axis
    ctx.strokeStyle='rgba(255,255,255,0.15)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(pad,pad+plotH);ctx.lineTo(W-pad,pad+plotH);ctx.stroke();
    for(let x=xMin;x<=xMax;x++){
      ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='10px JetBrains Mono';ctx.textAlign='center';
      ctx.fillText(x,toX(x),pad+plotH+14);
    }

    // Real distribution
    ctx.beginPath();
    for(let px=pad;px<W-pad;px++){
      const x=xMin+(px-pad)/(W-2*pad)*(xMax-xMin);
      const py=pad+plotH-gaussian(x,mu_real,sigma_real)/maxPdf*plotH*0.9;
      if(px===pad) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.strokeStyle='#06B6D4';ctx.lineWidth=2.5;ctx.shadowColor='#06B6D4';ctx.shadowBlur=8;ctx.stroke();ctx.shadowBlur=0;

    // Fake distribution
    ctx.beginPath();
    for(let px=pad;px<W-pad;px++){
      const x=xMin+(px-pad)/(W-2*pad)*(xMax-xMin);
      const py=pad+plotH-gaussian(x,mu_g,sigma_g)/maxPdf*plotH*0.9;
      if(px===pad){ctx.moveTo(px,py);}else ctx.lineTo(px,py);
    }
    ctx.strokeStyle='#7C3AED';ctx.lineWidth=2.5;ctx.shadowColor='#7C3AED';ctx.shadowBlur=8;ctx.stroke();ctx.shadowBlur=0;

    // Fill under real
    ctx.beginPath();
    for(let px=pad;px<W-pad;px++){
      const x=xMin+(px-pad)/(W-2*pad)*(xMax-xMin);
      const py=pad+plotH-gaussian(x,mu_real,sigma_real)/maxPdf*plotH*0.9;
      if(px===pad) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.lineTo(W-pad,pad+plotH);ctx.lineTo(pad,pad+plotH);ctx.closePath();
    ctx.fillStyle='rgba(6,182,212,0.08)';ctx.fill();

    // Labels
    ctx.fillStyle='#67E8F9';ctx.font='11px Inter';ctx.textAlign='left';
    ctx.fillText(`Real: N(${mu_real}, ${sigma_real})`,pad+10,pad+20);
    ctx.fillStyle='#A78BFA';
    ctx.fillText(`Fake: N(${mu_g.toFixed(2)}, ${sigma_g.toFixed(2)})`,pad+10,pad+36);

    // Progress bar (convergence)
    const dist=Math.abs(mu_g-mu_real)+Math.abs(sigma_g-sigma_real);
    const maxDist=Math.abs(0-mu_real)+Math.abs(1-sigma_real);
    const progress=1-Math.min(1,dist/maxDist);
    ctx.fillStyle='rgba(255,255,255,0.1)';
    ctx.fillRect(pad,pad+plotH+30,W-2*pad,16);
    const col=progress>0.8?'#10B981':progress>0.5?'#F59E0B':'#EF4444';
    ctx.fillStyle=col;ctx.shadowColor=col;ctx.shadowBlur=8;
    ctx.fillRect(pad,pad+plotH+30,(W-2*pad)*progress,16);ctx.shadowBlur=0;
    ctx.fillStyle='rgba(255,255,255,0.5)';ctx.font='10px Inter';ctx.textAlign='center';
    ctx.fillText(`Convergence: ${(progress*100).toFixed(1)}%`,W/2,pad+plotH+42);

    // Loss curves
    if(dLosses.length>2){
      const lh=100,ly=pad+plotH+60;
      ctx.fillStyle='rgba(255,255,255,0.2)';ctx.font='11px Inter';ctx.textAlign='center';
      ctx.fillText('Loss curves',W/2,ly-8);
      const maxL=Math.max(...dLosses,...gLosses,0.1);
      [[dLosses,'#06B6D4','D Loss'],[gLosses,'#7C3AED','G Loss']].forEach(([arr,col,lbl])=>{
        ctx.beginPath();
        arr.forEach((v,i)=>{
          const px2=pad+i/(Math.max(arr.length-1,1))*(W-2*pad);
          const py2=ly+lh-v/maxL*lh;
          if(i===0)ctx.moveTo(px2,py2);else ctx.lineTo(px2,py2);
        });
        ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.stroke();
        ctx.fillStyle=col;ctx.font='10px Inter';ctx.textAlign='left';
        ctx.fillText(lbl,pad+2,ly+(arr===dLosses?14:28));
      });
    }
  }

  window.ganStartStop=function(){
    if(running){
      running=false;cancelAnimationFrame(animId);
      document.querySelector('#gan-canvas').previousElementSibling&&null;
      document.querySelectorAll('.btn').forEach(b=>{if(b.textContent.includes('Stop'))b.textContent='▶ Start Training';});
    }else{
      running=true;
      document.querySelectorAll('.btn').forEach(b=>{if(b.textContent.includes('Start'))b.textContent='⏹ Stop';});
      function loop(){ trainStep();draw(); if(running)animId=requestAnimationFrame(loop); }
      loop();
    }
  };
  window.ganReset=function(){
    running=false;cancelAnimationFrame(animId);
    step=0;mu_g=0;sigma_g=1;dLosses=[];gLosses=[];
    document.getElementById('gan-step').textContent='0';
    document.getElementById('gan-dloss').textContent='—';
    document.getElementById('gan-gloss').textContent='—';
    document.querySelectorAll('.btn').forEach(b=>{if(b.textContent.includes('Stop'))b.textContent='▶ Start Training';});
    draw();
  };

  renderKatex(document.getElementById('gan-formula'),
    `\\min_G\\max_D\\ \\mathbb{E}[\\log D(x)]+\\mathbb{E}[\\log(1-D(G(z)))]`);

  window.__labCleanup=function(){running=false;cancelAnimationFrame(animId);};
  draw();
}
