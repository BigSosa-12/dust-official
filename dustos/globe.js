/* The globe (the project's own artwork, animated) and the wallet vault. The motion here is
   decoration; only the pulses and the readout under the globe come from real chain events. */
(()=>{
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
function loop(el,draw){let raf=0,on=false,last=0;const run=()=>{cancelAnimationFrame(raf);if(on&&!document.hidden&&!still)raf=requestAnimationFrame(step)};
  const step=t=>{raf=requestAnimationFrame(step);if(t-last<33)return;last=t;draw(t/1000)};
  new IntersectionObserver(e=>{on=e[0].isIntersecting;run()},{rootMargin:'60px'}).observe(el);document.addEventListener('visibilitychange',run);draw(0)}

function globe(){
  const W=1170,H=656,box=document.createElement('div');box.className='do-globe-stage';
  const img=new Image();img.src='assets/globe.webp';img.width=W;img.height=H;img.alt='Gold network globe';img.loading='lazy';img.decoding='async';
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;cv.setAttribute('aria-hidden','true');box.append(img,cv);
  const g=cv.getContext('2d'),C={x:588,y:214,r:155},rings=[[590,404,445,206,.34,3],[590,372,325,148,-.5,2],[584,358,162,76,.8,2]];
  const nodes=[[63,631],[999,318],[294,426],[832,271],[448,485],[284,414],[721,627],[981,336],[896,420],[135,456],[1140,551],[713,560],[904,132],[839,152],[564,360],[767,499],[848,528],[442,609],[660,95],[520,98],[276,222],[790,241],[165,336],[465,416],[884,435],[823,477],[749,503],[846,594],[377,150],[408,197]];
  const glow=rgb=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.2,`rgba(${rgb},.9)`);gr.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=gr;x.fillRect(0,0,64,64);return c};
  const gold=glow('255,190,70'),green=glow('20,241,149'),red=glow('255,61,90');let pulses=[];
  const dot=(s,x,y,d,a)=>{g.globalAlpha=a;g.drawImage(s,x-d/2,y-d/2,d,d)};
  const behind=(x,y,sin)=>sin<0&&(x-C.x)**2+(y-C.y)**2<C.r*C.r;
  loop(box,t=>{
    g.clearRect(0,0,W,H);g.globalCompositeOperation='lighter';g.globalAlpha=1;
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
    g.globalAlpha=1;g.globalCompositeOperation='source-over'});
  return {el:box,pulse(up){if(!still&&pulses.length<5)pulses.push({up,n:Math.random()*nodes.length|0})}}}

function vault(){
  const S=1170,box=document.createElement('div');box.className='do-vault-stage';
  const img=new Image();img.src='assets/vault.webp';img.width=S;img.height=S;img.alt='Gold vault';img.loading='lazy';img.decoding='async';
  const cv=document.createElement('canvas');cv.width=S;cv.height=S;cv.setAttribute('aria-hidden','true');box.append(img,cv);
  const g=cv.getContext('2d'),C={x:588,y:587},HINGE=815;
  const door=[[442,351],[728,351],[815,437],[815,739],[728,811],[440,811],[357,731],[357,640],[322,640],[322,540],[357,540],[357,437]];
  const body=[[430,292],[742,292],[868,420],[868,736],[748,860],[842,900],[960,900],[956,960],[222,960],[222,900],[335,900],[425,860],[304,736],[304,420]];
  const nodes=[[543,542],[597,527],[614,519],[639,557],[612,571],[584,585],[537,612],[640,614],[592,661],[608,641]];
  const path=p=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()};
  const spot=(x,y,r,rgb,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${rgb},${a})`);gr.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)};
  let open=0,target=0,last=0,burst=0;
  const motes=Array.from({length:46},(_,i)=>({x:120+(i*379)%930,y:(i*541)%1000,s:14+(i*7)%23,p:i}));
  function draw(t){
    const dt=Math.min(.05,Math.max(0,t-last));last=t;open+=(target-open)*Math.min(1,dt*2.2);if(still)open=target;burst=Math.max(0,burst-dt*.7);
    g.clearRect(0,0,S,S);const beat=.5+.5*Math.sin(t*2.2),boost=1+open*.8+burst*1.5;
    /* light beams sweeping behind the vault */
    g.save();path(body);g.rect(S,0,-S,S);g.clip('evenodd');g.globalCompositeOperation='lighter';
    for(let i=0;i<18;i++){const a=i*Math.PI/9+t*.07,v=Math.max(0,Math.sin(t*1.1+i*2.3)),w=.028;g.fillStyle=`rgba(255,200,90,${Math.min(.3,.11*v*boost)})`;g.beginPath();g.moveTo(C.x,C.y);g.lineTo(C.x+900*Math.cos(a-w),C.y+900*Math.sin(a-w));g.lineTo(C.x+900*Math.cos(a+w),C.y+900*Math.sin(a+w));g.fill()}
    g.restore();
    /* open door: gold light inside, door swung on its right-hand hinges */
    if(open>.01&&img.complete&&img.naturalWidth){
      g.save();path(door);g.clip();g.fillStyle='#120b01';g.fillRect(0,0,S,S);spot(C.x-60,C.y,330,'255,222,140',1);spot(C.x-60,C.y,150,'255,250,225',.9);
      for(const m of motes){const a=t*.5+m.p,r=(m.p*37+t*40)%250;g.fillStyle=`rgba(255,244,200,${1-r/250})`;g.beginPath();g.arc(C.x-60+r*Math.cos(a*.3+m.p*2.4),C.y+r*Math.sin(a*.3+m.p*2.4),3,0,7);g.fill()}
      g.restore();
      const k=1-open*.82;g.save();g.translate(HINGE,C.y);g.transform(k,0,0,1,0,0);g.translate(-HINGE,-C.y);path(door);g.clip();g.drawImage(img,0,0,S,S);g.fillStyle=`rgba(0,0,0,${open*.35})`;g.fillRect(0,0,S,S);g.restore()}
    g.globalCompositeOperation='lighter';
    const k=1-open*.82,cx=HINGE+(C.x-HINGE)*k;/* the core rides on the door */
    g.save();g.translate(cx,C.y);g.scale(k,1);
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
  return {el:box,set(on){if(on&&!target)burst=1;target=on?1:0;if(still){open=target;draw(last)}}}}
window.DustArt={globe,vault};
})();
