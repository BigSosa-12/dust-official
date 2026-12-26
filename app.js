(()=>{
const MINT='DprTrFkug9DH4LWqKTjmcJTHrZM3GhDm2jERrARRpump';
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);

/* copy contract */
function fallbackCopy(){const t=document.createElement('textarea');t.value=MINT;t.style.position='fixed';t.style.opacity=0;document.body.appendChild(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}t.remove();return ok}
$$('.copy').forEach(b=>b.addEventListener('click',async()=>{
  let ok=true;try{await navigator.clipboard.writeText(MINT)}catch(e){ok=fallbackCopy()}
  const em=b.querySelector('em');em.textContent=ok?'Copied ✓':'Press and hold the address to copy';
  setTimeout(()=>em.textContent='Copy contract',1800)}));

/* section reveal */
if('IntersectionObserver' in window&&!still){
  document.documentElement.classList.add('js');
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
  $$('.reveal').forEach(el=>io.observe(el));
}

/* parallax */
const stage=$('#stage');let px=0,py=0,queued=false;
function para(){queued=false;const y=Math.min(scrollY,innerHeight);stage.style.transform=`translate3d(${px}px,${y*.18+py}px,0)`}
function ask(){if(!queued&&!still){queued=true;requestAnimationFrame(para)}}
addEventListener('scroll',ask,{passive:true});
addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;px=(e.clientX/innerWidth-.5)*-18;py=(e.clientY/innerHeight-.5)*-12;ask()},{passive:true});

/* gold dust */
const c=$('#dust'),g=c.getContext('2d');let W,H,P=[],raf=0,last=0,blank=false;
const spr=document.createElement('canvas');spr.width=spr.height=32;
{const s=spr.getContext('2d'),r=s.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'rgba(255,240,190,1)');r.addColorStop(.3,'rgba(233,180,80,.75)');r.addColorStop(1,'rgba(200,140,40,0)');s.fillStyle=r;s.fillRect(0,0,32,32)}
function size(){const d=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;c.width=W*d;c.height=H*d;g.setTransform(d,0,0,d,0,0);
  const n=W<760?26:60;P=Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()**2*5+1.2,vx:Math.random()*10+3,vy:-(Math.random()*9+2),p:Math.random()*7}))}
function frame(t){raf=requestAnimationFrame(frame);if(t-last<33)return;if(scrollY<innerHeight*.8&&stage.classList.contains('live')){if(!blank){g.clearRect(0,0,W,H);blank=true}last=t;return}blank=false;const dt=Math.min((t-last)/1000,.05);last=t;g.clearRect(0,0,W,H);
  for(const q of P){q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.y<-12)q.y=H+12;if(q.x>W+12)q.x=-12;
    g.globalAlpha=.18+.5*Math.abs(Math.sin(t/1400+q.p));g.drawImage(spr,q.x-q.r,q.y-q.r,q.r*2,q.r*2)}}
if(!still){size();let w=innerWidth;addEventListener('resize',()=>{if(innerWidth!==w){w=innerWidth;size()}});raf=requestAnimationFrame(frame);
  document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(raf);if(!document.hidden)raf=requestAnimationFrame(frame)})}

})();
