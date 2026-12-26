/* DUST OS candle chart. Draws only the candles it is given. A cached static layer holds the
   data; a second pass adds decorative light, so animation costs very little. */
window.DustChart=(wrap)=>{
const cv=document.createElement('canvas'),tip=document.createElement('div'),base=document.createElement('canvas');
tip.className='do-tip';tip.hidden=true;wrap.append(cv,tip);
cv.setAttribute('role','img');cv.setAttribute('aria-label','Price candle chart with volume');
const g=cv.getContext('2d'),b=base.getContext('2d'),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let data=[],tf='15m',W=0,H=0,D=1,count=60,end=0,hover=null,visible=false,raf=0,jolt=null,key='',last=0,geo=null,dirty=true,born=0,morph=null,axis=null,pulse=null;
const UP='#14f195',DN='#ff3d5a',GOLD='#f2cf72',BLUE='#38c6ff',AX=64,PAD=10;
const price=v=>v>=1000?v.toLocaleString('en-US',{maximumFractionDigits:0}):v>=1?v.toFixed(2):v>=.001?v.toFixed(5):v.toPrecision(3);
const sub=v=>{if(v>=.001)return '$'+price(v);const [m,e]=v.toExponential(3).split('e'),z=-e-1;return '$0.0'+String(z).replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d])+m.replace('.','')};
const vol=v=>v>=1e9?(v/1e9).toFixed(2)+'B':v>=1e6?(v/1e6).toFixed(2)+'M':v>=1e3?(v/1e3).toFixed(1)+'K':v.toFixed(2);
const stamp=t=>new Date(t).toLocaleString('en-US',tf==='1D'?{month:'short',day:'numeric'}:{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
function size(){const r=wrap.getBoundingClientRect();D=Math.min(devicePixelRatio||1,2);if(!r.width)return;W=r.width;H=r.height;
  for(const c of [cv,base]){c.width=Math.round(W*D);c.height=Math.round(H*D)}dirty=true;paint(0)}
function view(){const n=Math.min(count,data.length),e=Math.max(n,Math.min(data.length,end));return {s:e-n,list:data.slice(e-n,e),n}}
const line=(c,pts,color,width,glow)=>{if(pts.length<2)return;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';
  if(glow){c.shadowColor=color;c.shadowBlur=glow}c.stroke();c.shadowBlur=0};
function layer(){
  dirty=false;b.setTransform(D,0,0,D,0,0);b.clearRect(0,0,W,H);geo=null;if(!data.length)return;
  const v=view(),lo=Math.min(...v.list.map(c=>c.l)),hi=Math.max(...v.list.map(c=>c.h)),span=(hi-lo)||hi*.02||1;let min=lo-span*.07,max=hi+span*.09;
  if(morph&&axis){min=axis.min+(min-axis.min)*morph.q;max=axis.max+(max-axis.max)*morph.q}
  const hasV=v.list.some(c=>c.v>0),PH=H-(hasV?H*.2+22:24),PW=W-AX-PAD,slot=PW/Math.max(v.n,8);
  /* few candles are centred so the plot never looks half empty */
  const off=PAD+(PW-slot*v.n)/2,x=i=>off+slot*(i+.5),y=p=>8+(max-p)/(max-min)*(PH-14);
  geo={v,x,y,slot,PH,PW,min,max,hasV};
  const bg=b.createLinearGradient(0,0,0,H);bg.addColorStop(0,'rgba(233,196,106,.09)');bg.addColorStop(.45,'rgba(233,196,106,.015)');bg.addColorStop(1,'rgba(56,198,255,.05)');b.fillStyle=bg;b.fillRect(0,0,W-AX,H-18);
  b.font='10px ui-monospace,monospace';b.textBaseline='middle';
  for(let i=0;i<6;i++){const p=min+(max-min)*i/5,yy=Math.round(y(p))+.5;b.fillStyle='rgba(233,196,106,.11)';b.fillRect(0,yy,W-AX,1);b.fillStyle='#a89d85';b.fillText(sub(p),W-AX+6,yy)}
  const step=Math.max(1,Math.ceil(110/slot));
  let edge=W-AX;
  for(let i=v.n-1;i>=0;i-=step){b.fillStyle='rgba(233,196,106,.06)';b.fillRect(Math.round(x(i)),0,1,H-18);b.fillStyle='#a89d85';b.textAlign='center';
    const t=stamp(v.list[i].t),half=b.measureText(t).width/2,cx=Math.max(half,Math.min(x(i),W-AX-half));
    if(cx+half<=edge){b.fillText(t,cx,H-8);edge=cx-half-12}b.textAlign='start'}
  const closes=v.list.map((c,i)=>[x(i),y(c.c)]),rising=v.list[v.n-1].c>=v.list[0].o,tint=rising?'20,241,149':'255,61,90';
  if(v.n>1){const a=b.createLinearGradient(0,0,0,PH);a.addColorStop(0,`rgba(${tint},.3)`);a.addColorStop(1,`rgba(${tint},0)`);
    b.beginPath();b.moveTo(closes[0][0],PH);closes.forEach(p=>b.lineTo(p[0],p[1]));b.lineTo(closes[v.n-1][0],PH);b.closePath();b.fillStyle=a;b.fill()}
  const bw=Math.max(1.5,Math.min(30,slot*.64)),vmax=Math.max(...v.list.map(c=>c.v||0))||1,glow=v.n<=120;
  v.list.forEach((c,i)=>{const up=c.c>=c.o,col=up?UP:DN,cx=x(i);
    if(hasV){const vh=Math.max(1,(c.v||0)/vmax*(H*.18)),grad=b.createLinearGradient(0,H-18-vh,0,H-18);grad.addColorStop(0,up?'rgba(20,241,149,.85)':'rgba(255,61,90,.85)');grad.addColorStop(1,up?'rgba(20,241,149,.08)':'rgba(255,61,90,.08)');
      b.fillStyle=grad;if(glow){b.shadowColor=col;b.shadowBlur=8}b.fillRect(cx-bw/2,H-18-vh,bw,vh);b.shadowBlur=0}
    if(glow){b.shadowColor=col;b.shadowBlur=i===v.n-1?20:10}
    b.fillStyle=col;b.fillRect(cx-.75,y(c.h),1.5,Math.max(1,y(c.l)-y(c.h)));
    const top=Math.min(y(c.o),y(c.c)),hh=Math.max(2,Math.abs(y(c.o)-y(c.c)));b.fillRect(cx-bw/2,top,bw,hh);b.shadowBlur=0;
    if(bw>5){b.fillStyle='rgba(255,255,255,.32)';b.fillRect(cx-bw/2+1,top,Math.max(1,bw*.18),hh)}});
  /* overlays appear only when there is enough history for them */
  const avg=n=>{const pts=[];for(let i=Math.max(n-1,v.s);i<v.s+v.n;i++){let s=0;for(let k=i-n+1;k<=i;k++)s+=data[k].c;pts.push([x(i-v.s),y(s/n)])}return pts};
  const vw=[];if(hasV){let pv=0,vv=0;data.slice(0,v.s+v.n).forEach((c,i)=>{pv+=(c.h+c.l+c.c)/3*c.v;vv+=c.v;if(i>=v.s&&vv)vw.push([x(i-v.s),y(pv/vv)])})}
  b.save();b.beginPath();b.rect(0,0,W-AX,PH);b.clip();
  line(b,vw,BLUE,1.3,8);if(data.length>=9)line(b,avg(9),GOLD,1.8,10);if(data.length>=21)line(b,avg(21),'#b98cff',1.3,8);
  /* short histories: a line through the real closes, and each candle's midpoint, in place of the averages */
  const mid=v.list.map((c,i)=>[x(i),y((c.h+c.l)/2)]);
  if(data.length<9)line(b,closes,GOLD,1.8,10);if(data.length<21)line(b,mid,'#b98cff',1.3,8);
  b.restore();
  geo.flows=[[data.length>=9?null:closes,'255,240,180'],[vw,'56,198,255'],[data.length>=21?avg(21):mid,'185,140,255']].filter(f=>f[0]&&f[0].length>1);
  geo.path=data.length>=9&&avg(9).length>1?avg(9):closes;
  /* highest and lowest point in view */
  b.fillStyle='#f6e3b0';b.font='9px ui-monospace,monospace';b.textAlign='center';
  const hiI=v.list.findIndex(c=>c.h===hi),loI=v.list.findIndex(c=>c.l===lo),lab=(t,i,yy)=>{const half=b.measureText(t).width/2;b.fillText(t,Math.max(half,Math.min(x(i),W-AX-half)),yy)};
  lab('H '+sub(hi),hiI,Math.max(7,y(hi)-8));lab('L '+sub(lo),loI,Math.min(PH-4,y(lo)+9));b.textAlign='start';
}
function step(t){
  if(!morph)return;const k=Math.min(1,(t-morph.at)/700),q=1-Math.pow(1-k,3),a=morph.from,b=morph.to,m=v=>a[v]+(b[v]-a[v])*q;
  morph.q=q;if(data[data.length-1]===morph.live){Object.assign(morph.live,{o:b.o,h:m('h'),l:m('l'),c:m('c'),v:b.v===null?null:(a.v||0)+(b.v-(a.v||0))*q});dirty=true}
  if(k>=1){if(data[data.length-1]===morph.live)Object.assign(morph.live,b);morph=null}}
function paint(t){
  if(!W)return;if(t)step(t);if(dirty)layer();g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);if(!geo)return;
  const {v,x,y,slot,PH,path,hasV,flows}=geo;
  const grow=still||!born||!t?1:Math.min(1,(t-born)/650);
  if(grow<1){const w=Math.ceil(cv.width*(1-Math.pow(1-grow,3)));g.drawImage(base,0,0,w,cv.height,0,0,w,cv.height)}else g.drawImage(base,0,0);
  g.setTransform(D,0,0,D,0,0);g.font='10px ui-monospace,monospace';g.textBaseline='middle';
  if(!still&&t){
    /* decoration only: a sweep of light, rising embers, a pulse travelling the average */
    const sx=((t/4200)%1.4)*(W-AX),sw=g.createLinearGradient(sx-90,0,sx,0);sw.addColorStop(0,'rgba(246,227,176,0)');sw.addColorStop(1,'rgba(246,227,176,.09)');
    g.fillStyle=sw;g.fillRect(Math.max(0,sx-90),0,Math.max(0,Math.min(90,W-AX-sx+90)),H-18);
    for(let i=0;i<14;i++){const px=((i*97.3+t/(60+i*5))%(W-AX)),py=PH-((t/(28+i*3)+i*53)%PH);g.globalAlpha=.18+.3*Math.abs(Math.sin(t/900+i));g.fillStyle=GOLD;g.fillRect(px,py,1.6,1.6)}
    g.globalAlpha=1;
    const dot=(px,py,rgb,size)=>{const r=g.createRadialGradient(px,py,0,px,py,size);r.addColorStop(0,`rgba(${rgb},.95)`);r.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=r;g.fillRect(px-size,py-size,size*2,size*2)};
    const run=(pts,rgb,speed,shift,size)=>{if(!pts||pts.length<2)return;const f=((t/speed+shift)%1)*(pts.length-1),i=Math.floor(f),a=pts[i],c=pts[i+1]||a,q=f-i;dot(a[0]+(c[0]-a[0])*q,a[1]+(c[1]-a[1])*q,rgb,size)};
    g.save();g.beginPath();g.rect(0,0,W-AX,PH);g.clip();
    run(path,'255,240,180',4200,0,16);run(path,'255,240,180',4200,.5,16);
    flows.forEach(([pts,rgb],n)=>{run(pts,rgb,3400+n*700,n*.33,13)});g.restore();
    /* light running along the current price, so even a single candle stays alive */
    const py=y(v.list[v.n-1].c),w=W-AX;dot((t/9)%w,py,'255,240,180',12);dot(w-(t/13)%w,py,'56,198,255',10);
  }
  const c=v.list[v.n-1],yy=y(c.c),col=c.c>=c.o?UP:DN,atEnd=v.s+v.n===data.length;
  if(!still&&t&&hasV){const w=W-AX,sx=((t/3100)%1.5)*w,vg=g.createLinearGradient(sx-60,0,sx+60,0);vg.addColorStop(0,'rgba(255,240,190,0)');vg.addColorStop(.5,'rgba(255,240,190,.16)');vg.addColorStop(1,'rgba(255,240,190,0)');
    g.globalCompositeOperation='lighter';g.fillStyle=vg;g.fillRect(Math.max(0,sx-60),PH,Math.max(0,Math.min(120,w-sx+60)),H-18-PH);g.globalCompositeOperation='source-over'}
  if(!still&&t&&pulse){const k=(t-pulse.at)/1100;if(k<1){const pg=g.createLinearGradient(0,yy-26,0,yy+26),rgb=pulse.up?'20,241,149':'255,61,90';pg.addColorStop(0,`rgba(${rgb},0)`);pg.addColorStop(.5,`rgba(${rgb},${.45*(1-k)})`);pg.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=pg;g.fillRect(0,yy-26,W-AX,52)}else pulse=null}
  g.setLineDash([2,5]);line(g,[[0,yy],[W-AX,yy]],col,1);g.setLineDash([]);
  g.shadowColor=col;g.shadowBlur=14;g.fillStyle=col;g.fillRect(W-AX+2,yy-9,AX-3,18);g.shadowBlur=0;g.fillStyle='#000';g.fillText(sub(c.c),W-AX+5,yy);
  if(!still&&t&&atEnd){const px=x(v.n-1),k=(t/1400)%1;g.beginPath();g.arc(px,yy,3+k*14,0,7);g.strokeStyle=`rgba(255,240,190,${.85*(1-k)})`;g.lineWidth=1.5;g.stroke()}
  /* bolt: only after a real move of 3% or more between two loads */
  if(jolt&&t){const k=(t-jolt.at)/1100;if(k<1&&!still){g.strokeStyle=jolt.up?UP:DN;g.shadowColor=g.strokeStyle;g.shadowBlur=18;g.globalAlpha=1-k;g.lineWidth=2;
      for(let n=0;n<2;n++){let px=x(v.n-1),py=0;g.beginPath();g.moveTo(px,py);while(py<yy){py=Math.min(yy,py+14);px+=(Math.random()-.5)*22;g.lineTo(px,py)}g.stroke()}
      g.globalAlpha=1;g.shadowBlur=0}else jolt=null}
  if(hover){const i=Math.max(0,Math.min(v.n-1,Math.floor((hover.x-x(0)+slot/2)/slot))),d=v.list[i],px=x(i);
    g.shadowColor=GOLD;g.shadowBlur=10;g.fillStyle='rgba(255,240,190,.7)';g.fillRect(px,0,1,H-18);g.fillRect(0,hover.y,W-AX,1);g.shadowBlur=0;
    if(hover.y<PH){const p=geo.max-(hover.y-8)/(PH-14)*(geo.max-geo.min);if(p>0){g.fillStyle=GOLD;g.fillRect(W-AX+2,hover.y-8,AX-3,16);g.fillStyle='#000';g.fillText(sub(p),W-AX+5,hover.y)}}
    tip.hidden=moving;tip.textContent=W<600?`${stamp(d.t)}\nO ${sub(d.o)}  H ${sub(d.h)}\nL ${sub(d.l)}  C ${sub(d.c)}`:`${stamp(d.t)}\nOpen ${sub(d.o)}  High ${sub(d.h)}\nLow ${sub(d.l)}  Close ${sub(d.c)}${hasV?'\nVolume $'+vol(d.v):''}`;
    tip.style.left=(px>W/2?8:Math.max(8,W-AX-tip.offsetWidth-8))+'px'}else tip.hidden=true;
}
function loop(t){raf=requestAnimationFrame(loop);if(t-last<33)return;last=t;paint(t)}
function run(){cancelAnimationFrame(raf);if(visible&&!document.hidden&&!still)raf=requestAnimationFrame(loop)}
const redraw=()=>{dirty=true;paint(0)};
new ResizeObserver(size).observe(wrap);
new IntersectionObserver(e=>{visible=e[0].isIntersecting;run()}).observe(wrap);
document.addEventListener('visibilitychange',run);
const clamp=()=>{count=Math.round(Math.max(8,Math.min(Math.max(data.length,8),count)));end=Math.max(Math.min(count,data.length),Math.min(data.length,end))};
const zoom=f=>{count*=f;clamp();redraw()};
/* visible date range is separate from candle interval */
const range=ms=>{if(!data.length)return;const cut=ms?data[data.length-1].t-ms:0;count=data.filter(c=>c.t>=cut).length;end=data.length;clamp();redraw()};
cv.addEventListener('wheel',e=>{if(!data.length)return;e.preventDefault();zoom(e.deltaY>0?1.15:1/1.15)},{passive:false});
const pts=new Map();let drag=null,pinch=null,moving=false;
const pos=e=>{const r=cv.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(x){}pts.set(e.pointerId,pos(e));drag={x:pos(e).x,end};hover=pos(e);
  moving=pts.size>1;
  if(pts.size===2){const [a,c]=[...pts.values()];pinch={d:Math.hypot(a.x-c.x,a.y-c.y),count};drag=null}paint(0)});
cv.addEventListener('pointermove',e=>{const p=pos(e);if(pts.has(e.pointerId))pts.set(e.pointerId,p);
  if(pinch&&pts.size===2){const [a,c]=[...pts.values()];count=pinch.count*pinch.d/Math.max(20,Math.hypot(a.x-c.x,a.y-c.y));clamp();redraw();return}
  hover=p;if(drag&&Math.abs(p.x-drag.x)>8&&data.length>count)moving=true;if(drag&&data.length>count&&geo){const n=Math.max(count,Math.min(data.length,Math.round(drag.end-(p.x-drag.x)/geo.slot)));if(n!==end){end=n;dirty=true}}paint(0)});
const up=e=>{pts.delete(e.pointerId);drag=null;if(pts.size<2)pinch=null;if(!pts.size){moving=false;if(e.pointerType==='touch'){hover=null;paint(0)}}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>{hover=null;paint(0)});
return {set(list,newTf,id){const same=id===key&&newTf===tf,prev=data[data.length-1],atEnd=end>=data.length,now=list[list.length-1];
    morph=null;axis=same&&geo?{min:geo.min,max:geo.max}:null;
    /* only the newest candle moves; history is drawn exactly as received */
    if(same&&prev&&now&&!still&&visible){const newer=now.t>prev.t,moved=!newer&&now.t===prev.t&&(now.c!==prev.c||now.h!==prev.h||now.l!==prev.l);
      if(newer||moved){const from=newer?{o:now.o,h:now.o,l:now.o,c:now.o,v:0}:{...prev},live={...now,...from,t:now.t};list=[...list.slice(0,-1),live];morph={at:performance.now(),from,to:{...now},live,q:0}}
      if(now.c!==prev.c)pulse={at:performance.now(),up:now.c>prev.c}}
    data=list;tf=newTf;key=id;
    if(!same){count=W<600?60:110;end=list.length;hover=null;born=performance.now()}else if(atEnd)end=list.length;
    clamp();if(atEnd||!same)end=list.length;
    if(same&&prev&&now&&Math.abs(now.c/prev.c-1)>=.03)jolt={at:performance.now(),up:now.c>prev.c};
    redraw();run()},zoom,range,fmt:sub,count:()=>data.length};
};
