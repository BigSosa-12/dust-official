/* DUST cinematic opening. 2.4 seconds, once per browsing session, skipped for reduced motion.
   The page loads normally underneath. Add ?intro=1 to the address to watch it again. */
(()=>{
const again=/[?&]intro=1\b/.test(location.search);
try{if(!again&&sessionStorage.getItem('dust.intro'))return;sessionStorage.setItem('dust.intro','1')}catch(e){}
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const css=document.createElement('style');
css.textContent=`
#intro{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent;animation:iOut .5s 1.9s cubic-bezier(.4,0,.2,1) forwards}
#intro .bg{position:absolute;inset:0;background:radial-gradient(ellipse 80% 45% at 50% 50%,#1b1303,#000 70%),#000;animation:iBg .45s ease-in both}
#intro canvas{position:absolute;inset:0;width:100%;height:100%}
#intro .shimmer{z-index:2;pointer-events:none}
#intro .words{position:relative;text-align:center;font-family:Cinzel,'Times New Roman',serif;font-weight:900;line-height:1.02;white-space:nowrap;animation:iDissolve .45s 1.92s ease-in forwards}
#intro .l{position:relative;display:block}
#intro .l i,#intro .l b{display:block;font-style:normal;font-weight:900;padding:0 .04em}
#intro .l i{position:absolute;inset:0;color:#5a3c08;text-shadow:0 1px 0 #7a5410,0 2px 0 #6c490d,0 3px 0 #5c3d09,0 4px 0 #4c3206,0 5px 0 #3c2704,0 6px 0 #2c1c02,0 12px 22px rgba(0,0,0,.9),0 0 46px rgba(242,190,70,.45)}
#intro .l b{position:relative;color:transparent;-webkit-background-clip:text;background-clip:text;background-image:linear-gradient(105deg,transparent 42%,rgba(255,255,255,.95) 50%,transparent 58%),linear-gradient(180deg,#fffbe6 0%,#ffe9a6 24%,#d9a93e 49%,#8a5f14 52%,#e9bd55 70%,#fff0b8 88%,#b98725 100%);background-size:260% 100%,100% 100%;background-position:120% 0,0 0;background-repeat:no-repeat;animation:iShine .55s .45s ease-out forwards}
#intro .a{font-size:clamp(17px,5.4vw,42px);letter-spacing:.2em;margin-bottom:.55em;animation:iSweep .5s .4s cubic-bezier(.2,.7,.2,1) both}
#intro .z{font-size:min(12.4vw,17vh,138px);letter-spacing:.01em;animation:iHit .5s .9s cubic-bezier(.16,1,.3,1) both}
#intro .z b{animation:iShine .6s 1.02s ease-out forwards}
#intro .streak{position:absolute;left:-30%;width:60%;height:2px;background:linear-gradient(90deg,transparent,#ffdf8a 60%,#fff);box-shadow:0 0 14px 2px rgba(255,205,100,.8);opacity:0;animation:iStreak .42s ease-in forwards}
#intro .ring{position:absolute;left:50%;top:50%;width:40vmax;height:40vmax;margin:-20vmax;border-radius:50%;border:2px solid #ffe29a;box-shadow:0 0 50px 8px rgba(255,200,90,.7),inset 0 0 50px 8px rgba(255,200,90,.5);opacity:0;animation:iRing .5s 1.88s cubic-bezier(.2,.6,.3,1) forwards}
#intro .flash{position:absolute;inset:0;background:radial-gradient(ellipse 60% 30% at 50% 52%,rgba(255,226,150,.85),transparent 70%);opacity:0;mix-blend-mode:screen;animation:iFlash .42s .92s ease-out forwards}
@keyframes iBg{from{opacity:1}}
@keyframes iSweep{from{clip-path:inset(-30% 100% -30% 0);filter:brightness(2.4)}to{clip-path:inset(-30% -5% -30% -5%);filter:brightness(1)}}
@keyframes iShine{to{background-position:-20% 0,0 0}}
@keyframes iHit{0%{opacity:0;transform:perspective(700px) translateZ(260px) rotateX(18deg);filter:brightness(3) blur(7px)}45%{opacity:1;transform:perspective(700px) translateZ(-26px);filter:brightness(1.5) blur(0)}100%{opacity:1;transform:none;filter:brightness(1)}}
@keyframes iStreak{0%{transform:translateX(0);opacity:0}20%{opacity:1}100%{transform:translateX(220vw);opacity:0}}
@keyframes iFlash{0%{opacity:0}18%{opacity:1}100%{opacity:0}}
@keyframes iDissolve{to{opacity:0;transform:scale(1.1);filter:blur(9px) brightness(2)}}
@keyframes iRing{0%{opacity:0;transform:scale(.05)}20%{opacity:1}100%{opacity:0;transform:scale(3.2)}}
@keyframes iOut{0%{opacity:1}35%{opacity:.82}100%{opacity:0;visibility:hidden}}`;
const el=document.createElement('div');el.id='intro';el.setAttribute('role','img');el.setAttribute('aria-label','Welcome to the future of crypto.');
const line=(cls,t)=>`<span class="l ${cls}"><i>${t}</i><b>${t}</b></span>`;
el.innerHTML=`<div class="bg"></div><canvas></canvas><div class="streak" style="top:38%;animation-delay:.38s"></div><div class="streak" style="top:47%;animation-delay:.55s"></div><div class="streak" style="top:61%;animation-delay:.9s"></div><div class="flash"></div><div class="words" aria-hidden="true">${line('a','WELCOME TO THE')}${line('z','FUTURE OF')}${line('z','CRYPTO.')}</div><div class="ring"></div><canvas class="shimmer" aria-hidden="true"></canvas>`;
document.head.append(css);document.body.prepend(el);window.__intro=true;

const cv=el.querySelector('canvas'),g=cv.getContext('2d'),W=innerWidth,H=innerHeight,D=Math.min(devicePixelRatio||1,1.5);
cv.width=W*D;cv.height=H*D;g.scale(D,D);
const R=Math.random,N=Math.min(520,Math.round(W*H/1400)+180);
/* every speck starts out in the dark and converges on the statement, then bursts away with it */
const dust=Array.from({length:N},()=>{const a=R()*7,r=(.45+R()*.6)*Math.max(W,H);return {sx:W/2+Math.cos(a)*r,sy:H/2+Math.sin(a)*r,
  tx:W/2+(R()-.5)*Math.min(W*.94,760),ty:H/2+(R()-.5)*Math.min(H*.34,300),vx:(R()-.5)*900,vy:(R()-.6)*700,s:.6+R()*2.1,d:R()*.35,c:R()<.2?'#fff6d6':R()<.6?'#f2cf72':'#c8912c'}});
/* fairy dust: soft gold motes that fall onto the lettering, roll around its edges, rest in the creases and tumble on */
const top=el.querySelector('.shimmer'),f=top.getContext('2d');top.width=W*D;top.height=H*D;f.scale(D,D);
const MW=Math.ceil(W),MH=Math.ceil(H),solid=new Uint8Array(MW*MH);
let box={l:W*.06,r:W*.94,t:H*.36,b:H*.64},lineTwo=H,motes=[],prev=0;
function measure(){ /* trace the real letters, using layout positions so the entrance animation does not skew them */
  const m=document.createElement('canvas');m.width=MW;m.height=MH;const c=m.getContext('2d',{willReadFrequently:true}),words=el.querySelector('.words');
  c.textBaseline='middle';c.fillStyle='#000';let l=W,r=0,tp=H,bt=0;
  for(const n of words.querySelectorAll('.l')){const st=getComputedStyle(n),size=parseFloat(st.fontSize),gap=parseFloat(st.letterSpacing)||0,text=n.querySelector('b').textContent;
    c.font=`900 ${size}px Cinzel, 'Times New Roman', serif`;const wide=[...text].reduce((a,ch)=>a+c.measureText(ch).width+gap,0);
    let x=words.offsetLeft+n.offsetLeft+(n.offsetWidth-wide)/2;const y=words.offsetTop+n.offsetTop+n.offsetHeight/2;
    l=Math.min(l,x);r=Math.max(r,x+wide);tp=Math.min(tp,y-size*.5);bt=Math.max(bt,y+size*.5);if(n.classList.contains('z'))lineTwo=Math.min(lineTwo,y-size*.55);
    for(const ch of text){c.fillText(ch,x,y);x+=c.measureText(ch).width+gap}}
  const a=c.getImageData(0,0,MW,MH).data;for(let i=0;i<solid.length;i++)solid[i]=a[i*4+3]>110?1:0;
  box={l,r,t:tp,b:bt}}
const sprite=rgb=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),gr=x.createRadialGradient(16,16,0,16,16,16);
  gr.addColorStop(0,'rgba(255,246,214,.95)');gr.addColorStop(.18,`rgba(${rgb},.95)`);gr.addColorStop(.45,`rgba(${rgb},.28)`);gr.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=gr;x.fillRect(0,0,32,32);return c};
const tints=[sprite('255,226,140'),sprite('255,196,78'),sprite('255,240,200')];
function seed(){const n=W<600?560:900,w=box.r-box.l;
  motes=Array.from({length:n},()=>({x:box.l-12+R()*(w+24),y:box.t-8-R()*R()*H*.1,vx:(R()-.5)*26,vy:35+R()*60,d:.35+R()*1.25,s:.6+R()*R()*1.9,c:tints[R()*3|0],p:R()*7,dir:R()<.5?-1:1,rest:0,ghost:0}))}
const hit=(x,y,two)=>{x|=0;y|=0;return x>=0&&y>=0&&x<MW&&y<MH&&(two||y<lineTwo)&&solid[y*MW+x]===1};
function step(p,dt,t){
  p.vy=Math.min(125,p.vy+300*dt);p.vx+=Math.sin(t*5+p.p)*36*dt;p.vx*=1-1.6*dt;p.ghost-=dt;
  const two=t>1, n=Math.max(1,Math.ceil(Math.max(Math.abs(p.vy),Math.abs(p.vx))*dt/1.2));
  for(let k=0;k<n;k++){const nx=p.x+p.vx*dt/n,ny=p.y+p.vy*dt/n;
    if(p.ghost>0||!hit(nx,ny+1,two)||hit(p.x,p.y,two)){p.x=nx;p.y=ny;continue}
    /* landed: roll off to whichever side is open, like a plinko peg */
    if(!hit(p.x+p.dir*1.5,p.y+1.5,two)){p.x+=p.dir*1.3;p.y+=1;p.vy=45;p.vx=p.dir*34}
    else if(!hit(p.x-p.dir*1.5,p.y+1.5,two)){p.dir=-p.dir;p.x+=p.dir*1.3;p.y+=1;p.vy=45;p.vx=p.dir*34}
    else{p.rest+=dt/n;if(!hit(p.x+p.dir*2,p.y,two))p.x+=p.dir*.8;else p.dir=-p.dir;p.vy=0;
      /* after a moment in a crease it slips through the gold and keeps falling */
      if(p.rest>.16+p.p*.045){p.ghost=.14+R()*.1;p.rest=0;p.vy=60}}
    if(R()<.025){p.vy=-55-R()*60;p.vx=p.dir*(20+R()*50);p.y-=1.5}
    break}}
function shimmer(t){
  const dt=Math.min(.05,Math.max(0,t-prev));prev=t;if(!motes.length){measure();seed()}
  /* fade the last frame so each mote leaves a soft thread behind it */
  f.globalCompositeOperation='destination-out';f.fillStyle=`rgba(0,0,0,${Math.min(1,dt*26)})`;f.fillRect(0,0,W,H);f.globalCompositeOperation='lighter';
  const out=t<1.95?1:Math.max(0,1-(t-1.95)/.42);
  for(const p of motes){const k=t-p.d;if(k<0)continue;step(p,dt,t);
    const glow=.72+.28*Math.sin(t*4+p.p),al=Math.min(1,k/.16)*out*glow*Math.max(0,1-Math.max(0,p.y-box.b)/(H*.14));
    if(al<=0)continue;const d=p.s*3.4;f.globalAlpha=al*.85;f.drawImage(p.c,p.x-d/2,p.y-d/2,d,d)}
  f.globalAlpha=1;f.globalCompositeOperation='source-over'}
let t0=0,done=false;
function bolt(y,from,to){g.beginPath();g.moveTo(from,y);for(let x=from+14;x<to;x+=14)g.lineTo(x,y+(R()-.5)*16);g.stroke()}
function frame(now){
  if(done)return;if(!t0)t0=now;const t=(now-t0)/1000;g.clearRect(0,0,W,H);g.globalCompositeOperation='lighter';
  for(const p of dust){let x,y,al;
    if(t<1.9){const k=Math.min(1,Math.max(0,(t-p.d*.4)/1.05)),q=1-Math.pow(1-k,3);x=p.sx+(p.tx-p.sx)*q+Math.sin(t*6+p.d*20)*4;y=p.sy+(p.ty-p.sy)*q;al=Math.min(1,t/.3)*(k<1?.95:.55)}
    else{const k=t-1.9;x=p.tx+p.vx*k;y=p.ty+p.vy*k+160*k*k;al=Math.max(0,1-k/.5)}
    g.globalAlpha=al*.45;g.fillStyle=p.c;g.fillRect(x,y,p.s*.7,p.s*.7)}
  if(t>.55&&t<2){g.strokeStyle='#ffe7a8';g.lineWidth=1;g.shadowColor='#ffb830';g.shadowBlur=10;g.globalAlpha=.75;
    const w=Math.min(W*.92,760),x=W/2-w/2,at=((t-.55)*1.9%1)*w;bolt(H/2+(R()-.5)*H*.2,x+Math.max(0,at-90),x+Math.min(w,at+40));g.shadowBlur=0}
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  shimmer(t);
  if(t<2.4)requestAnimationFrame(frame)}
document.fonts&&document.fonts.load("900 40px Cinzel").then(()=>{if(motes.length)measure()},()=>{});
requestAnimationFrame(frame);
const end=()=>{if(done)return;done=true;el.remove();css.remove()};
el.addEventListener('click',end);el.addEventListener('animationend',e=>{if(e.animationName==='iOut')end()});setTimeout(end,2400);
})();
