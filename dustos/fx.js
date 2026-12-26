/* DUST OS energy engine: one controller for the terminal's motion. It only decorates values the
   data layer has already drawn; it never creates or changes a number. Animations run only for
   sections on screen, stop when the tab is hidden, thin out on slow devices and stay off for reduced motion. */
(()=>{
const root=document.getElementById('terminal');if(!root||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const shell=root.querySelector('.do-shell');if(!shell)return;
root.classList.add('fx');
const add=(el,cls)=>{const i=document.createElement('i');i.className=cls;i.setAttribute('aria-hidden','true');el.append(i);return i};
/* a different phase for every element, so nothing pulses in step */
const phase=el=>el.style.setProperty('--d',(-Math.random()*9).toFixed(2)+'s');
const sections=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('on',e.isIntersecting)),{rootMargin:'80px'});
function dress(){
  root.querySelectorAll('.do-coin:not(.skel):not([data-fx])').forEach(c=>{c.dataset.fx=1;phase(c);add(c,'fx-led');add(c,'fx-glass')});
  root.querySelectorAll('.do-metric:not([data-fx]),.do-group:not([data-fx]),.do-part:not([data-fx])').forEach(c=>{c.dataset.fx=1;phase(c)});
  root.querySelectorAll('.do-trend,.do-chartrow,.do-metrics,.do-zone:not([data-fx-s])').forEach(s=>{if(!s.dataset.fxS){s.dataset.fxS=1;sections.observe(s);if(s.classList.contains('do-zone'))add(s,'fx-scan')}})}
/* flash a reading only when its verified text has actually changed */
const seen=new Map();
function changes(){
  root.querySelectorAll('.do-facts .do-row,.do-shield .do-row,.do-meters .do-ring,.do-wallet .do-row').forEach(r=>{
    const label=(r.querySelector('span,small')||r).textContent,val=(r.querySelector('b')||r).textContent,k=r.parentNode.className+'|'+label,old=seen.get(k);
    seen.set(k,val);if(old!==undefined&&old!==val){r.classList.remove('fx-changed');void r.offsetWidth;r.classList.add('fx-changed')}})}
let pending=0;
new MutationObserver(()=>{if(!pending)pending=setTimeout(()=>{pending=0;dress();changes()},120)}).observe(shell,{childList:true,subtree:true});
dress();
/* radar sweep in the Intelligence Radar heading */
const radar=[...root.querySelectorAll('.do-zone h3')].find(h=>/Radar/.test(h.textContent));if(radar)add(radar,'fx-radar');
/* energy burst where a coin or control is tapped */
shell.addEventListener('pointerdown',e=>{const t=e.target.closest('.do-coin,.do-rail a,.do-go,.do-bar button');if(!t||t.disabled)return;
  const r=shell.getBoundingClientRect(),b=add(shell,'fx-burst');b.style.left=(e.clientX-r.left)+'px';b.style.top=(e.clientY-r.top)+'px';
  b.style.setProperty('--c',t.classList.contains('neg')?'255,61,90':t.classList.contains('pos')?'20,241,149':'242,207,114');setTimeout(()=>b.remove(),750)},{passive:true});
document.addEventListener('visibilitychange',()=>root.classList.toggle('paused',document.hidden));
/* adaptive: if this device cannot keep up, drop the costliest layers */
let n=0,slow=0,last=0;const probe=t=>{if(last&&!document.hidden&&t-last>42)slow++;last=t;if(++n<150)requestAnimationFrame(probe);else if(slow>60)root.classList.add('lite')};
setTimeout(()=>requestAnimationFrame(probe),6000);
})();
