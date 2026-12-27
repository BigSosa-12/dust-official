/* The globe (the project's own artwork, animated) and the wallet vault. The motion here is
   decoration; only the pulses and the readout under the globe come from real chain events. */
(()=>{
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
function loop(el,draw){let raf=0,on=false,last=0;const run=()=>{cancelAnimationFrame(raf);if(on&&!document.hidden&&!still)raf=requestAnimationFrame(step)};
  const step=t=>{raf=requestAnimationFrame(step);if(t-last<33)return;last=t;draw(t/1000)};
  new IntersectionObserver(e=>{on=e[0].isIntersecting;run()},{rootMargin:'60px'}).observe(el);document.addEventListener('visibilitychange',run);draw(0)}

function globe(){
  const W=1170,H=780,TOP=124,box=document.createElement('div');box.className='do-globe-stage';
  const img=new Image();img.src='assets/globe.webp?v=3';img.width=W;img.height=H;img.alt='Gold network globe';img.loading='lazy';img.decoding='async';
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;cv.setAttribute('aria-hidden','true');box.append(img,cv);
  const g=cv.getContext('2d'),C={x:588,y:214,r:155},rings=[[590,404,445,206,.34,3],[590,372,325,148,-.5,2],[584,358,162,76,.8,2]];
  const nodes=[[63,631],[999,318],[294,426],[832,271],[448,485],[284,414],[721,627],[981,336],[896,420],[135,456],[1140,551],[713,560],[904,132],[839,152],[564,360],[767,499],[848,528],[442,609],[660,95],[520,98],[276,222],[790,241],[165,336],[465,416],[884,435],[823,477],[749,503],[846,594],[377,150],[408,197]];
  const glow=rgb=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.2,`rgba(${rgb},.9)`);gr.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=gr;x.fillRect(0,0,64,64);return c};
  const gold=glow('255,190,70'),green=glow('20,241,149'),red=glow('255,61,90');let pulses=[];
  const dot=(s,x,y,d,a)=>{g.globalAlpha=a;g.drawImage(s,x-d/2,y-d/2,d,d)};
  const behind=(x,y,sin)=>sin<0&&(x-C.x)**2+(y-C.y)**2<C.r*C.r;
  const white=glow('255,236,180'),R=(a,b)=>a+Math.random()*(b-a);
  const stars=Array.from({length:90},(_,i)=>({x:R(0,W),y:R(6,330),s:R(3,8),p:R(0,7),v:R(.4,1.6)})).filter(p=>(p.x-C.x)**2+(p.y-C.y-TOP)**2>(C.r+40)**2);
  let fly=[],dust=[],prev=0,next=0;
  const launch=t=>{const a=R(-Math.PI*1.08,Math.PI*.08),v=R(95,200);fly.push({x:C.x+Math.cos(a)*C.r*.8,y:C.y+TOP+Math.sin(a)*C.r*.8,vx:Math.cos(a)*v,vy:Math.sin(a)*v-20,born:t,life:R(.8,1.7),trail:[]})};
  function sparks(t,dt){
    if(t>next&&fly.length<13){launch(t);next=t+R(.1,.26)}
    fly=fly.filter(n=>{n.x+=n.vx*dt;n.y+=n.vy*dt;n.vx*=1-.5*dt;n.vy*=1-.5*dt;n.trail.push([n.x,n.y]);if(n.trail.length>12)n.trail.shift();
      const k=(t-n.born)/n.life;
      if(k>=1){for(let i=0;i<20&&dust.length<420;i++)dust.push({x:n.x+R(-6,6),y:n.y+R(-6,6),vx:n.vx*.25+R(-38,38),vy:n.vy*.25+R(-45,20),born:t,life:R(1.3,3),s:R(10,24),p:R(0,7)});return false}
      g.globalAlpha=.55*(1-k*.5);g.strokeStyle='#ffd27a';g.lineWidth=2;g.beginPath();n.trail.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
      dot(white,n.x,n.y,46,1-k*.3);dot(gold,n.x,n.y,92,.6);return true});
    dust=dust.filter(d=>{const k=(t-d.born)/d.life;if(k>=1)return false;d.vy+=34*dt;d.vx*=1-1.1*dt;d.vy*=1-.7*dt;d.x+=(d.vx+Math.sin(t*2.2+d.p)*14)*dt;d.y+=d.vy*dt;
      const tw=.55+.45*Math.sin(t*9+d.p*3);dot(d.s>18?gold:white,d.x,d.y,d.s*(1-k*.4),(1-k)*tw);return true})}
  loop(box,t=>{
    const dt=Math.min(.05,Math.max(0,t-prev));prev=t;
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.globalCompositeOperation='lighter';
    for(const p of stars)dot(white,p.x,p.y,p.s*2,.18+.5*Math.max(0,Math.sin(t*p.v+p.p)));
    g.setTransform(1,0,0,1,0,TOP);g.globalAlpha=1;
    /* turning meridians and a travelling sheen, kept off the bar columns in front of the globe */
    g.save();g.beginPath();g.arc(C.x,C.y,C.r,0,7);g.clip();g.beginPath();g.rect(0,0,W,H);
    g.moveTo(470,400);g.lineTo(470,348);g.lineTo(560,334);g.lineTo(640,262);g.lineTo(745,145);g.lineTo(770,145);g.lineTo(770,400);g.closePath();g.clip('evenodd');
    for(let k=0;k<12;k++){const lon=t*.5+k*Math.PI/6,front=Math.cos(lon);if(front<=0)continue;
      g.beginPath();for(let i=0;i<=30;i++){const la=-Math.PI/2+i*Math.PI/30,x=C.x+C.r*Math.sin(lon)*Math.cos(la)+Math.sin(la)*-14,y=C.y-C.r*Math.sin(la);i?g.lineTo(x,y):g.moveTo(x,y)}
      g.strokeStyle='#ffd98a';g.lineWidth=2.2;g.globalAlpha=.55*front;g.stroke();
      for(let i=1;i<8;i++){const la=-Math.PI/2+((i/8+t*.07+k*.13)%1)*Math.PI;dot(gold,C.x+C.r*Math.sin(lon)*Math.cos(la)-14*Math.sin(la),C.y-C.r*Math.sin(la),13,.9*front)}}
    const sx=C.x-C.r*2+((t/5.5)%1)*C.r*4,gr=g.createLinearGradient(sx-70,0,sx+70,60);gr.addColorStop(0,'rgba(255,236,190,0)');gr.addColorStop(.5,'rgba(255,236,190,.28)');gr.addColorStop(1,'rgba(255,236,190,0)');g.globalAlpha=1;g.fillStyle=gr;g.fillRect(C.x-C.r,C.y-C.r,C.r*2,C.r*2);g.restore();
    /* comets orbiting the rings, passing behind the globe */
    for(const [cx,cy,rx,ry,speed,n] of rings)for(let k=0;k<n;k++){const a=t*speed+k*7/n;
      for(let i=22;i>=0;i--){const b=a-Math.sign(speed)*i*.022,x=cx+rx*Math.cos(b),y=cy+ry*Math.sin(b);if(behind(x,y,Math.sin(b)))continue;dot(gold,x,y,i?26-i:44,i?.55*(1-i/23):1)}}
    nodes.forEach(([x,y],i)=>{const s=Math.sin(t*(1.3+(i%5)*.37)+i*2.1);if(s>.3)dot(gold,x,y,24+26*s,(s-.3)*1.3)});
    for(let i=0;i<22;i++){const x=252+i*23.5,y=505-i*8.6-(i>12?(i-12)*13:0),s=Math.sin(t*2.4-i*.45);if(s>.6)dot(gold,x,y-18,46,(s-.6)*2)}
    /* one ripple per real price change: green up, red down */
    pulses=pulses.filter(p=>{const k=(t-(p.t??(p.t=t)))/1.4;if(k>=1)return false;g.globalAlpha=1-k;g.strokeStyle=p.up?'#14f195':'#ff3d5a';g.lineWidth=7*(1-k)+1;g.beginPath();g.ellipse(590,400,70+k*420,32+k*196,0,0,7);g.stroke();
      dot(p.up?green:red,nodes[p.n][0],nodes[p.n][1],90,1-k);return true});
    g.setTransform(1,0,0,1,0,0);sparks(t,dt);
    g.globalAlpha=1;g.globalCompositeOperation='source-over'});
  return {el:box,pulse(up){if(!still&&pulses.length<5)pulses.push({up,n:Math.random()*nodes.length|0})}}}

function vault(){
  const S=1170,box=document.createElement('div');box.className='do-vault-stage';box.setAttribute('role','button');box.tabIndex=0;box.setAttribute('aria-label','Open or close the vault');
  const img=new Image();img.src='assets/vault.webp?v=2';img.width=S;img.height=S;img.alt='Gold vault';img.loading='lazy';img.decoding='async';
  const cv=document.createElement('canvas');cv.width=S;cv.height=S;cv.setAttribute('aria-hidden','true');box.append(img,cv);
  const g=cv.getContext('2d'),C={x:588,y:587},HINGE=815;
  const door=[[442,351],[728,351],[815,437],[815,739],[728,811],[440,811],[357,731],[357,640],[322,640],[322,540],[357,540],[357,437]];
  const body=[[430,292],[742,292],[868,420],[868,736],[748,860],[842,900],[960,900],[956,960],[222,960],[222,900],[335,900],[425,860],[304,736],[304,420]];
  const nodes=[[543,542],[597,527],[614,519],[639,557],[612,571],[584,585],[537,612],[640,614],[592,661],[608,641]];
  const path=p=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()};
  const spot=(x,y,r,rgb,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${rgb},${a})`);gr.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)};
  let open=0,target=0,last=0,burst=0;
  const ANGLE=1.26,F=2100,THICK=74;
  const hole=[[442,351],[728,351],[815,437],[815,739],[728,811],[440,811],[357,731],[357,437]];
  const shell=[[430,292],[742,292],[868,420],[868,736],[748,860],[425,860],[304,736],[304,420],[430,292]];
  function along(p,u){let L=0;const l=p.slice(1).map((q,i)=>{const d=Math.hypot(q[0]-p[i][0],q[1]-p[i][1]);L+=d;return d});let x=u*L,i=0;while(i<l.length-1&&x>l[i])x-=l[i++];const k=x/l[i];return [p[i][0]+(p[i+1][0]-p[i][0])*k,p[i][1]+(p[i+1][1]-p[i][1])*k]}
  const poly=(pts,fill)=>{path(pts);g.fillStyle=fill;g.fill()};
  const grad=(x0,y0,x1,y1,...c)=>{const x=g.createLinearGradient(x0,y0,x1,y1);c.forEach((v,i)=>x.addColorStop(i/(c.length-1),v));return x};
  /* the room: walls running back to a smaller rear wall, shelves of bars, light from the back */
  function interior(t){
    const V=[560,560],deep=(p,k)=>[V[0]+(p[0]-V[0])*k,V[1]+(p[1]-V[1])*k],back=hole.map(p=>deep(p,.56));
    g.save();path(hole);g.clip();g.fillStyle='#0b0701';g.fillRect(300,300,600,600);
    const shade=['#8a6420','#6d4c16','#5a3d10','#3f2a0a','#2e1e07','#4a3310','#745219','#94702a'];
    hole.forEach((p,i)=>{const j=(i+1)%8,q=hole[j];poly([p,q,back[j],back[i]],grad(p[0],p[1],back[i][0],back[i][1],shade[i],'#1a1103'));
      for(const k of [.86,.72]){const a=deep(p,k),b=deep(q,k);g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=5;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();g.strokeStyle='rgba(255,220,140,.4)';g.lineWidth=2;g.beginPath();g.moveTo(a[0],a[1]-3);g.lineTo(b[0],b[1]-3);g.stroke()}
      g.strokeStyle='rgba(255,226,150,.35)';g.lineWidth=2;g.beginPath();g.moveTo(...p);g.lineTo(...back[i]);g.stroke()});
    poly(back,'#3a2606');spot(560,540,210,'255,214,120',.95);spot(560,540,80,'255,250,225',.9+.1*Math.sin(t*3));
    for(const y of [648,742]){const x0=462,x1=668;poly([[x0,y],[x1,y],[x1+34,y+26],[x0-34,y+26]],grad(0,y,0,y+26,'#b98a2e','#5c3f0e'));poly([[x0-34,y+26],[x1+34,y+26],[x1+34,y+40],[x0-34,y+40]],'#241804');
      const rows=y>700?[[0,5],[1,4]]:[[0,4],[1,3],[2,2]];
      for(const [r,n] of rows)for(let i=0;i<n;i++){const w=44,x=565-n*(w+4)/2+i*(w+4),b=y+12-r*20;
        poly([[x,b-18],[x+w,b-18],[x+w-5,b-28],[x+5,b-28]],grad(x,b-28,x+w,b-18,'#fff3bd','#e2ab3c'));poly([[x-3,b],[x+w+3,b],[x+w,b-18],[x,b-18]],grad(0,b-18,0,b,'#e6b544','#7a520f'))}}
    for(const m of motes.slice(0,26)){const x=470+(m.x%200),y=780-((m.y+t*m.s*2)%420);spot(x,y,8,'255,240,190',.5+.5*Math.sin(t*3+m.p))}
    g.fillStyle=grad(357,0,520,0,'rgba(0,0,0,.6)','rgba(0,0,0,0)');g.fillRect(357,351,170,470);
    g.restore();
    /* the machined lip of the frame */
    g.lineJoin='round';for(const [w,c] of [[18,'#4a3208'],[11,'#c9962f'],[3,'#ffeeb4']]){path(hole);g.strokeStyle=c;g.lineWidth=w;g.stroke()}}
  /* the door: a solid slab turning on its right-hand hinges, drawn with true perspective */
  let face=null;
  function slab(co,si){
    if(!face){face=document.createElement('canvas');face.width=face.height=S;const f=face.getContext('2d');f.beginPath();door.forEach(([x,y],i)=>i?f.lineTo(x,y):f.moveTo(x,y));f.clip();f.drawImage(img,0,0,S,S)}
    const P=(x,y,t)=>{const d=HINGE-x,X=HINGE-d*co-t*si,z=d*si-t*co,s=F/(F-z);return [C.x+(X-C.x)*s,C.y+(y-C.y)*s]};
    g.save();g.shadowColor='rgba(0,0,0,.75)';g.shadowBlur=46;g.shadowOffsetX=-24;g.shadowOffsetY=20;poly(hole.map(([x,y])=>P(x,y,THICK)),'#241703');g.restore();
    const light=['#f6d880','#c7942f','#7c5612','#6b4a0f','#543909','#a57a22','#e9c35e','#fbe39a'];
    hole.forEach((p,i)=>{const q=hole[(i+1)%8],a=P(p[0],p[1],0),b=P(q[0],q[1],0),c=P(q[0],q[1],THICK),d=P(p[0],p[1],THICK);
      poly([a,b,c,d],grad(a[0],a[1],d[0],d[1],'#fff0b4',light[i],light[i],'#2c1d04'));
      for(const [at,col,w] of [[.34,'rgba(30,18,0,.8)',5],[.42,'rgba(255,236,170,.75)',2],[.72,'rgba(30,18,0,.7)',4]]){const m=P(p[0],p[1],THICK*at),n=P(q[0],q[1],THICK*at);g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(...m);g.lineTo(...n);g.stroke()}
      g.strokeStyle='rgba(20,12,0,.85)';g.lineWidth=2;path([a,b,c,d]);g.stroke()});
    /* locking bolts standing out of the free edge */
    for(const y of [470,690]){const a=P(357,y,THICK*.5),b=P(318,y,THICK*.5);g.lineCap='round';for(const [w,c] of [[30,'#3a2705'],[23,'#b8892a'],[9,'#fff0bd']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()}}
    const x0=322,step=4;
    for(let x=x0;x<HINGE;x+=step){const w=Math.min(step,HINGE-x),d=HINGE-x,s=F/(F-d*si),X=C.x+(HINGE-d*co-C.x)*s,d2=d-w,s2=F/(F-d2*si),X2=C.x+(HINGE-d2*co-C.x)*s2;
      g.drawImage(face,x,0,w,S,X,C.y-C.y*s,X2-X+1,S*s)}
    g.save();path(hole.map(([x,y])=>P(x,y,0)));g.fillStyle=`rgba(0,0,0,${open*.22})`;g.fill();g.strokeStyle='rgba(255,240,185,.85)';g.lineWidth=4;g.stroke();g.restore()}
  const motes=Array.from({length:46},(_,i)=>({x:120+(i*379)%930,y:(i*541)%1000,s:14+(i*7)%23,p:i}));
  function draw(t){
    const dt=Math.min(.05,Math.max(0,t-last));last=t;open+=(target-open)*Math.min(1,dt*2.2);if(still)open=target;burst=Math.max(0,burst-dt*.7);
    g.clearRect(0,0,S,S);const beat=.5+.5*Math.sin(t*2.2),boost=1+open*.8+burst*1.5;
    /* light beams sweeping behind the vault */
    g.save();g.beginPath();g.rect(0,0,S,880);g.clip();path(body);g.rect(S,0,-S,S);g.clip('evenodd');g.globalCompositeOperation='lighter';
    for(let i=0;i<18;i++){const a=i*Math.PI/9+t*.07,v=Math.max(0,Math.sin(t*1.1+i*2.3)),w=.028;g.fillStyle=`rgba(255,200,90,${Math.min(.3,.11*v*boost)})`;g.beginPath();g.moveTo(C.x,C.y);g.lineTo(C.x+900*Math.cos(a-w),C.y+900*Math.sin(a-w));g.lineTo(C.x+900*Math.cos(a+w),C.y+900*Math.sin(a+w));g.fill()}
    g.restore();
    const ready=img.complete&&img.naturalWidth,th=open*ANGLE,co=Math.cos(th),si=Math.sin(th);
    if(open>.004&&ready){
      /* cover the latch left on the frame, then build the room behind the door */
      g.drawImage(img,316,425,44,105,316,536,44,108);
      interior(t);
    }
    /* highlights running along the steel edges of the body */
    g.globalCompositeOperation='lighter';g.lineCap='round';
    for(let i=0;i<2;i++){let u=(t*.09+i*.5)%1;for(let j=0;j<16;j++){const p=along(shell,(u-j*.006+1)%1),q=along(shell,(u-(j+1)*.006+1)%1);if(Math.hypot(p[0]-q[0],p[1]-q[1])<60){g.strokeStyle=`rgba(255,244,205,${.85*(1-j/16)})`;g.lineWidth=7-j*.35;g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke()}}}
    shell.forEach(([x,y],i)=>{const v=Math.sin(t*1.9+i*2.6);if(v>.82)spot(x,y,42,'255,248,220',(v-.82)*5)});
    g.globalCompositeOperation='source-over';
    if(open>.004&&ready)slab(co,si);
    g.globalCompositeOperation='lighter';
    const dc=HINGE-C.x,cz=dc*Math.sin(open*ANGLE),cs=F/(F-cz),cx=C.x+(HINGE-dc*Math.cos(open*ANGLE)-C.x)*cs;/* the core rides on the door */
    g.save();g.translate(cx,C.y);g.scale(Math.max(.05,Math.cos(open*ANGLE))*cs,cs);
    spot(0,0,185+25*beat+burst*240,'255,190,70',Math.min(.6,.16+.14*beat+burst*.5));
    g.lineCap='round';
    for(let i=0;i<3;i++){const a=t*(i%2?-1.3:1.7)+i*2.1;for(let j=0;j<14;j++){g.strokeStyle=`rgba(255,246,210,${.75*(1-j/14)})`;g.lineWidth=11-j*.6;const d=(i%2?1:-1)*j*.055;g.beginPath();g.arc(0,0,120+i*5,a+d,a+d+.06);g.stroke()}}
    for(let i=0;i<26;i++){const a=i*2.39,p=(t*(.5+(i%5)*.12)+i*.137)%1,r=132+p*(70+burst*130);g.strokeStyle=`rgba(255,214,120,${(1-p)*.8})`;g.lineWidth=3;g.beginPath();g.moveTo(r*Math.cos(a),r*Math.sin(a));g.lineTo((r+16)*Math.cos(a),(r+16)*Math.sin(a));g.stroke()}
    nodes.forEach(([x,y],i)=>{const v=Math.sin(t*2.6+i*1.7);if(v>.1)spot(x-C.x,y-C.y,22+14*v,'255,250,220',v*.95)});
    g.restore();
    /* ceiling lamp, platform lights, floor glow and drifting dust */
    spot(590,95,240,'255,235,190',.08+.07*Math.sin(t*1.4));
    for(const x of [285,890])spot(x,925,60,'255,210,110',.35+.3*beat);
    spot(588,1090,190,'255,180,60',.1+.1*beat+burst*.25);
    for(const m of motes){const y=1000-((m.y+t*m.s)%1000),v=.5+.5*Math.sin(t*1.7+m.p);spot(m.x+18*Math.sin(t*.6+m.p),y,9,'255,226,150',v*.8)}
    g.globalCompositeOperation='source-over'}
  loop(box,draw);img.addEventListener('load',()=>draw(last));
  const flip=()=>{if(!target)burst=1;target=target?0:1;if(still){open=target;draw(last)}};
  box.addEventListener('click',flip);box.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip()}});
  return {el:box,set(on){if(on&&!target)burst=1;target=on?1:0;if(still){open=target;draw(last)}}}}
window.DustArt={globe,vault};
})();
