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
/* gold shimmer falling across the front of the letters */
const top=el.querySelector('.shimmer'),f=top.getContext('2d');top.width=W*D;top.height=H*D;f.scale(D,D);
const band=Math.min(W*.96,820),fall=Array.from({length:W<600?150:230},(_,i)=>({x:W/2+(R()-.5)*band,y:H*.24+R()*H*.16,v:H*(.12+R()*.2),d:.4+R()*1.1,s:.7+R()*1.7,p:R()*7,f:9+R()*14,star:i%9===0}));
function shimmer(t){f.clearRect(0,0,W,H);f.globalCompositeOperation='lighter';
  const out=t<1.9?1:Math.max(0,1-(t-1.9)/.45);
  for(const p of fall){const k=t-p.d;if(k<0||!out)continue;
    const x=p.x+Math.sin(k*3+p.p)*7,y=p.y+p.v*k+H*.11*k*k,tw=.5+.5*Math.sin(t*p.f+p.p),al=Math.min(1,k/.18)*out*(.35+.65*tw);
    f.globalAlpha=al;f.fillStyle=tw>.82?'#fffbe8':'#f2cf72';f.beginPath();f.arc(x,y,p.s*(.6+.5*tw),0,7);f.fill();
    f.globalAlpha=al*.45;f.fillRect(x-.4,y-p.s*6,.8,p.s*5);
    if(p.star&&tw>.6){const r=p.s*5*tw;f.globalAlpha=al;f.fillRect(x-r,y-.5,r*2,1);f.fillRect(x-.5,y-r,1,r*2)}}
  f.globalAlpha=1;f.globalCompositeOperation='source-over'}
let t0=0,done=false;
function bolt(y,from,to){g.beginPath();g.moveTo(from,y);for(let x=from+14;x<to;x+=14)g.lineTo(x,y+(R()-.5)*16);g.stroke()}
function frame(now){
  if(done)return;if(!t0)t0=now;const t=(now-t0)/1000;g.clearRect(0,0,W,H);g.globalCompositeOperation='lighter';
  for(const p of dust){let x,y,al;
    if(t<1.9){const k=Math.min(1,Math.max(0,(t-p.d*.4)/1.05)),q=1-Math.pow(1-k,3);x=p.sx+(p.tx-p.sx)*q+Math.sin(t*6+p.d*20)*4;y=p.sy+(p.ty-p.sy)*q;al=Math.min(1,t/.3)*(k<1?.95:.55)}
    else{const k=t-1.9;x=p.tx+p.vx*k;y=p.ty+p.vy*k+160*k*k;al=Math.max(0,1-k/.5)}
    g.globalAlpha=al;g.fillStyle=p.c;g.fillRect(x,y,p.s,p.s)}
  if(t>.55&&t<2){g.strokeStyle='#ffe7a8';g.lineWidth=1;g.shadowColor='#ffb830';g.shadowBlur=10;g.globalAlpha=.75;
    const w=Math.min(W*.92,760),x=W/2-w/2,at=((t-.55)*1.9%1)*w;bolt(H/2+(R()-.5)*H*.2,x+Math.max(0,at-90),x+Math.min(w,at+40));g.shadowBlur=0}
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  shimmer(t);
  if(t<2.4)requestAnimationFrame(frame)}
requestAnimationFrame(frame);
const end=()=>{if(done)return;done=true;el.remove();css.remove()};
el.addEventListener('click',end);el.addEventListener('animationend',e=>{if(e.animationName==='iOut')end()});setTimeout(end,2400);
})();
