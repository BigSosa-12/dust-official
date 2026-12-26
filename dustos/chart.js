/* DUST OS candle chart. Draws only the candles it is given; motion is decoration on top. */
window.DustChart=(wrap)=>{
const cv=document.createElement('canvas'),tip=document.createElement('div');tip.className='do-tip';tip.hidden=true;wrap.append(cv,tip);
cv.setAttribute('role','img');cv.setAttribute('aria-label','Price candle chart with volume');
const g=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let data=[],tf='15m',W=0,H=0,count=60,end=0,hover=null,visible=false,raf=0,flash=0,key='',last=0;
const UP='#14d98a',DN='#e5384f',GOLD='#e9c46a',BLUE='#38b6ff',AX=62,PAD=12;
const price=v=>v>=1000?v.toLocaleString('en-US',{maximumFractionDigits:0}):v>=1?v.toFixed(2):v>=.001?v.toFixed(5):v.toPrecision(3);
const sub=v=>{if(v>=.001)return '$'+price(v);const [m,e]=v.toExponential(2).split('e'),z=-e-1;return '$0.0'+String(z).replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d])+m.replace('.','')};
const stamp=t=>new Date(t).toLocaleString('en-US',tf==='1D'?{month:'short',day:'numeric'}:{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
function size(){const r=wrap.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(!r.width)return;W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);draw(0)}
function view(){const n=Math.min(count,data.length),e=Math.max(n,Math.min(data.length,end));return {s:e-n,list:data.slice(e-n,e),n}}
function geom(v){const lo=Math.min(...v.list.map(c=>c.l)),hi=Math.max(...v.list.map(c=>c.h)),span=(hi-lo)||hi*.02||1;
  const min=lo-span*.08,max=hi+span*.08,ph=H*.76,slot=(W-AX-PAD)/Math.max(v.n,12);
  return {min,max,ph,slot,x:i=>W-AX-slot*(v.n-i-.5),y:p=>10+(max-p)/(max-min)*(ph-20)}}
function line(pts,color,width){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.stroke()}
function draw(t){
  if(!W)return;g.clearRect(0,0,W,H);if(!data.length)return;
  const v=view(),m=geom(v),vmax=Math.max(...v.list.map(c=>c.v))||1;
  g.font='10px ui-monospace,monospace';g.textBaseline='middle';
  for(let i=0;i<5;i++){const p=m.min+(m.max-m.min)*i/4,y=m.y(p);g.fillStyle='rgba(233,196,106,.08)';g.fillRect(0,y,W-AX,1);g.fillStyle='#8d8574';g.fillText(sub(p),W-AX+6,y)}
  const bw=Math.max(1,Math.min(14,m.slot*.68));
  v.list.forEach((c,i)=>{const up=c.c>=c.o,col=up?UP:DN,x=m.x(i),vh=c.v/vmax*(H*.19);
    g.fillStyle=up?'rgba(20,217,138,.28)':'rgba(229,56,79,.28)';g.fillRect(x-bw/2,H-16-vh,bw,vh);
    g.fillStyle=col;g.fillRect(x-.5,m.y(c.h),1,Math.max(1,m.y(c.l)-m.y(c.h)));
    if(i===v.n-1){g.shadowColor=col;g.shadowBlur=12}
    g.fillRect(x-bw/2,Math.min(m.y(c.o),m.y(c.c)),bw,Math.max(1.5,Math.abs(m.y(c.o)-m.y(c.c))));g.shadowBlur=0});
  const ma=[],vw=[];let pv=0,vv=0;
  data.slice(0,v.s+v.n).forEach((c,i)=>{pv+=(c.h+c.l+c.c)/3*c.v;vv+=c.v;const k=i-v.s;if(k<0)return;
    if(i>=8)ma.push([m.x(k),m.y(data.slice(i-8,i+1).reduce((s,d)=>s+d.c,0)/9)]);if(vv)vw.push([m.x(k),m.y(pv/vv)])});
  g.save();g.beginPath();g.rect(0,0,W-AX,m.ph);g.clip();line(ma,GOLD,1.4);line(vw,BLUE,1);
  const path=ma.length>2?ma:vw;
  if(!still&&t&&path.length>2){const f=(t/5000)%1*(path.length-1),i=Math.floor(f),a=path[i],b=path[i+1],k=f-i,x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k;
    const r=g.createRadialGradient(x,y,0,x,y,11);r.addColorStop(0,'rgba(255,236,170,.9)');r.addColorStop(1,'rgba(233,196,106,0)');g.fillStyle=r;g.fillRect(x-11,y-11,22,22)}
  g.restore();
  const c=v.list[v.n-1],y=m.y(c.c),col=c.c>=c.o?UP:DN;
  g.setLineDash([3,4]);line([[0,y],[W-AX,y]],col,1);g.setLineDash([]);
  g.fillStyle=col;g.fillRect(W-AX+2,y-9,AX-4,18);g.fillStyle='#000';g.fillText(sub(c.c),W-AX+6,y);
  if(!still&&t&&v.s+v.n===data.length){const x=m.x(v.n-1),k=(t/1600)%1;g.beginPath();g.arc(x,y,3+k*10,0,7);g.strokeStyle=`rgba(233,196,106,${.7*(1-k)})`;g.lineWidth=1;g.stroke()}
  g.fillStyle='#8d8574';const step=Math.max(1,Math.ceil(150/m.slot));g.textAlign='center';
  for(let i=v.n-1;i>=0;i-=step){const tw=g.measureText(stamp(v.list[i].t)).width/2;g.fillText(stamp(v.list[i].t),Math.max(tw,Math.min(m.x(i),W-AX-tw)),H-7)}g.textAlign='start';
  if(flash&&t){const k=(t-flash)/900;if(k<1&&!still){g.strokeStyle=`rgba(120,200,255,${.8*(1-k)})`;g.lineWidth=1.5;let px=m.x(v.n-1),py=0;g.beginPath();g.moveTo(px,py);
      while(py<y){py=Math.min(y,py+16);px+=(Math.random()-.5)*18;g.lineTo(px,py)}g.stroke()}else flash=0}
  if(hover!==null){const i=Math.max(0,Math.min(v.n-1,v.n-1-Math.floor((W-AX-hover.x)/m.slot))),d=v.list[i],x=m.x(i);
    g.fillStyle='rgba(246,227,176,.35)';g.fillRect(x,0,1,H-16);g.fillRect(0,hover.y,W-AX,1);
    tip.hidden=false;tip.textContent=`${stamp(d.t)}\nOpen ${sub(d.o)}  High ${sub(d.h)}\nLow ${sub(d.l)}  Close ${sub(d.c)}\nVolume $${price(d.v)}`;
    tip.style.left=(x>W/2?8:W-AX-tip.offsetWidth-8)+'px'}else tip.hidden=true;
}
function loop(t){raf=requestAnimationFrame(loop);if(t-last<33)return;last=t;draw(t)}
function run(){cancelAnimationFrame(raf);if(visible&&!document.hidden&&!still)raf=requestAnimationFrame(loop)}
new ResizeObserver(size).observe(wrap);
new IntersectionObserver(e=>{visible=e[0].isIntersecting;run()}).observe(wrap);
document.addEventListener('visibilitychange',run);
const zoom=f=>{count=Math.round(Math.max(12,Math.min(Math.max(data.length,24),count*f)));end=Math.max(Math.min(count,data.length),end);draw(0)};
cv.addEventListener('wheel',e=>{if(!data.length)return;e.preventDefault();zoom(e.deltaY>0?1.15:1/1.15)},{passive:false});
const pts=new Map();let drag=null,pinch=null;
const pos=e=>{const r=cv.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,pos(e));drag={x:pos(e).x,end};hover=pos(e);
  if(pts.size===2){const [a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),count};drag=null}draw(0)});
cv.addEventListener('pointermove',e=>{const p=pos(e);if(pts.has(e.pointerId))pts.set(e.pointerId,p);
  if(pinch&&pts.size===2){const [a,b]=[...pts.values()];count=pinch.count;zoom(pinch.d/Math.max(20,Math.hypot(a.x-b.x,a.y-b.y)));return}
  hover=p;if(drag&&data.length>count){const slot=(W-AX-PAD)/count;end=Math.max(count,Math.min(data.length,Math.round(drag.end-(p.x-drag.x)/slot)))}draw(0)});
const up=e=>{pts.delete(e.pointerId);drag=null;if(pts.size<2)pinch=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>{hover=null;draw(0)});
return {set(list,newTf,id){const same=id===key&&newTf===tf,prev=data[data.length-1],atEnd=end>=data.length;
    data=list;tf=newTf;key=id;
    if(!same){count=W<600?48:90;end=list.length;hover=null}else if(atEnd)end=list.length;
    const now=list[list.length-1];if(same&&prev&&now&&Math.abs(now.c/prev.c-1)>=.03)flash=performance.now();
    draw(0);run()},zoom,fmt:sub};
};
