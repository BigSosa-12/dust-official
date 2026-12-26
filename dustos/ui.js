/* DUST OS terminal UI. External text is only ever inserted as text, never as HTML. */
(()=>{
const C=window.DustCore,root=document.getElementById('terminal');if(!C||!root)return;
const h=(tag,attrs={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v===null||v===undefined||v===false)continue;
  if(k==='class')e.className=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v)}
  e.append(...kids.flat().filter(k=>k!==null&&k!==undefined&&k!==false));return e};
const fill=(e,...kids)=>{e.replaceChildren(...kids.flat().filter(Boolean));return e};
const usd=n=>n===null||n===undefined?'—':n>=1e9?'$'+(n/1e9).toFixed(2)+'B':n>=1e6?'$'+(n/1e6).toFixed(2)+'M':n>=1e3?'$'+(n/1e3).toFixed(2)+'K':'$'+n.toFixed(2);
const int=n=>n===null||n===undefined?'—':Math.round(n).toLocaleString('en-US');
const pct=(n,d=1)=>n===null||n===undefined?'—':(n>0?'+':'')+n.toFixed(d)+'%';
const short=a=>a.slice(0,4)+'…'+a.slice(-4);
const age=t=>{if(!t)return '—';const h_=(Date.now()-t)/36e5;return h_<1?Math.max(1,Math.round(h_*60))+' min':h_<48?Math.round(h_)+' h':Math.round(h_/24)+' d'};
const clock=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit'});
const ext=(href,text,cls)=>h('a',{href,target:'_blank',rel:'noopener noreferrer',class:cls},text);

const LEARN={
 price:['Price','The latest swap price reported for this token. Thin markets can move a lot on one small trade.'],
 mcap:['Market cap','Price × circulating supply, as the source reports it. It is not money held anywhere and you could not sell the whole supply at this price.'],
 fdv:['FDV','Fully diluted value: price × total supply, including tokens not yet circulating. When supply is fully circulating it matches market cap.'],
 liq:['Liquidity','Value available in the trading pool. Low liquidity means selling can move the price sharply. Tokens still on a bonding curve may not report it.'],
 holders:['Holders','Accounts holding the token. One person can own many, and pools or curves can be counted.'],
 curve:['Bonding curve','Pump.fun sells the first tokens along a price curve. At 100% the token moves to a regular pool. Progress is computed from the curve balance.'],
 shield:['How DUST Shield scores','Seven checks, same weights for every token, including $DUST. Unknown checks are left out; under 70% evidence coverage there is no score. An active mint or freeze authority, or a restrictive token extension, caps the score at 40. It is not an audit and no score means safe.'],
 wallet:['Wallet safety','Only paste a public address. Never paste a private key or seed phrase anywhere. This scanner never asks you to connect, sign or send. Your address is sent to public Jupiter and Solana RPC services to read it, and is not stored here.'],
 rent:['Recoverable rent','Each token account holds a small SOL deposit. An empty account you control can usually be closed to get it back. This page only estimates; it closes nothing.'],
 momentum:['Momentum','Compares the last hour of volume with the 24-hour hourly average. Below $1,000 of daily volume the ratio is noise, so none is shown.'],
 whale:['Large swaps','Swaps in this pool above $500 or 0.5% of liquidity, from the recent trade feed. A wallet-to-wallet transfer is not a buy or sell and is not listed.']};
function info(id){const [title,text]=LEARN[id];const box=h('span',{class:'do-learn',hidden:true},h('b',{},title+'. '),text);
  const b=h('button',{type:'button',class:'do-i','aria-label':'Explain '+title,'aria-expanded':'false',onclick:()=>{box.hidden=!box.hidden;b.setAttribute('aria-expanded',String(!box.hidden))}},'i');return [b,box]}

/* ---- layout ---- */
const input=h('input',{class:'do-input',type:'search',placeholder:'Search a token name, symbol or contract',autocomplete:'off',spellcheck:'false','aria-label':'Search Solana tokens'});
const results=h('div',{class:'do-results',hidden:true});
const form=h('form',{class:'do-search',role:'search'},input,h('button',{class:'do-go',type:'submit'},'Search'),results);
const head=h('div',{class:'do-token'});
const tfBar=h('div',{class:'do-tfs',role:'group','aria-label':'Timeframe'});
const chartBox=h('div',{class:'do-chart'}),chartMsg=h('p',{class:'do-empty',hidden:true}),chartNote=h('p',{class:'do-note'});
const metrics=h('div',{class:'do-metrics'});
const radar={momentum:h('div'),whale:h('div'),holders:h('div'),pulse:h('div',{class:'do-stream'})};
const shieldBox=h('div',{class:'do-shield'});
const wInput=h('input',{class:'do-input',placeholder:'Paste a public wallet address',autocomplete:'off',spellcheck:'false','aria-label':'Public Solana wallet address'});
const wOut=h('div',{class:'do-wallet','aria-live':'polite'});
const sources=h('p',{class:'do-note do-src'},'Data: ',ext('https://dexscreener.com','DEX Screener'),' · ',ext('https://www.geckoterminal.com','Charts by GeckoTerminal'),' · ',ext('https://jup.ag','Jupiter'),' · ',ext('https://rugcheck.xyz','RugCheck'),' · ',ext('https://www.coingecko.com','CoinGecko'),' · Solana public RPC. Read-only. Not financial advice.');
const zone=(title,id,...kids)=>h('div',{class:'do-zone'},h('h3',{},title,id?info(id):null),...kids);
fill(root,
  h('p',{class:'kicker'},'DUST OS'),h('h2',{},'DUST Intelligence'),
  h('div',{class:'do-shell glass'},form,head,
    h('div',{class:'do-chartwrap'},h('div',{class:'do-bar'},tfBar,h('div',{class:'do-zoom'},h('button',{type:'button','aria-label':'Zoom in',onclick:()=>chart.zoom(1/1.3)},'+'),h('button',{type:'button','aria-label':'Zoom out',onclick:()=>chart.zoom(1.3)},'−'))),chartBox,chartMsg,chartNote),
    metrics,
    h('div',{class:'do-radar'},zone('Momentum','momentum',radar.momentum),zone('Large swaps','whale',radar.whale),zone('Holders','holders',radar.holders)),
    zone('Market pulse',null,radar.pulse),
    zone('DUST Shield','shield',shieldBox),
    zone('Wallet Intelligence','wallet',
      h('form',{class:'do-search do-wform',onsubmit:e=>{e.preventDefault();scan()}},wInput,h('button',{class:'do-go',type:'submit'},'Scan')),wOut),
    sources));
const chart=window.DustChart(chartBox);

/* ---- state ---- */
let mint=C.OFFICIAL,tf='15m',m=null,sec=null,seq=0,visible=false,timers=[],prevVals={},retried=0,flashes={};
const current=n=>n===seq;
for(const k of Object.keys(C.TF))tfBar.append(h('button',{type:'button','data-tf':k,'aria-pressed':String(k===tf),onclick:()=>{tf=k;for(const b of tfBar.children)b.setAttribute('aria-pressed',String(b.dataset.tf===tf));chartMsg.hidden=true;loadChart(seq)}},k));

/* green / red and a bolt only when a source reports a different number */
const BOLT=1600,HOLD=5000,NS='http://www.w3.org/2000/svg';
function bolt(){const s=document.createElementNS(NS,'svg'),p=document.createElementNS(NS,'path');s.setAttribute('viewBox','0 0 100 24');s.setAttribute('preserveAspectRatio','none');s.setAttribute('aria-hidden','true');s.setAttribute('class','do-bolt');
  p.setAttribute('d','M0 14 L12 7 L19 16 L31 5 L40 18 L52 9 L60 15 L72 4 L81 17 L90 8 L100 12');p.setAttribute('pathLength','100');s.append(p);return s}
function metric(key,label,value,src,learn,cls,raw){
  const was=prevVals[key],now=Date.now();
  if(typeof raw==='number'){if(was!==undefined&&raw!==was.raw&&value!==was.value)flashes[key]={dir:raw>was.raw?'rise':'fall',at:now};prevVals[key]={raw,value}}
  const f=flashes[key],age_=f?now-f.at:HOLD,on=age_<HOLD;
  const b=h('b',{class:[cls,on?f.dir:''].filter(Boolean).join(' ')},value);
  if(on){b.style.animationDelay=-age_+'ms';if(age_<BOLT){const s=bolt();s.firstChild.style.animationDelay=-age_+'ms';b.append(s)}setTimeout(()=>{b.classList.remove('rise','fall');b.querySelector('svg')?.remove()},HOLD-age_)}
  return h('div',{class:'do-metric'},h('span',{},label,learn?info(learn):null),b,h('small',{},value==='—'?'Unavailable':src||''))}
function renderMarket(){
  if(!m){fill(head,h('b',{},'No market found'),h('span',{},short(mint)));fill(metrics);return}
  const official=mint===C.OFFICIAL,dusty=!official&&/dust/i.test(m.symbol+' '+m.name);
  fill(head,h('b',{},m.name),h('span',{},'$'+m.symbol+' · '+short(mint)),
    official?h('em',{class:'ok'},'Official $DUST contract'):dusty?h('em',{class:'bad'},'Not the official $DUST'):h('em',{},'Third-party token'),
    h('span',{class:'do-fresh'},(m.stale?'Delayed data · ':'Updated ')+clock(m.at)),
    !official?h('button',{type:'button',class:'do-back',onclick:()=>select(C.OFFICIAL)},'Back to $DUST'):null);
  const src=m.src,curve=sec&&sec.curve;
  fill(metrics,
    metric('price','Price',m.price===null?'—':chart.fmt(m.price),src.price,'price','',m.price),
    metric('chg','24h change',pct(m.chg24),src.chg24,null,m.chg24>0?'up':m.chg24<0?'down':'',m.chg24),
    metric('mcap','Market cap',usd(m.mcap),src.mcap,'mcap','',m.mcap),metric('fdv','FDV',usd(m.fdv),src.fdv,'fdv','',m.fdv),
    metric('vol','24h volume',usd(m.vol24),src.vol24,null,'',m.vol24),metric('liq','Liquidity',usd(m.liq),src.liq,'liq','',m.liq),
    metric('holders','Holders',int(m.holders??(sec&&sec.holders)),m.holders!==null?src.holders:'RugCheck','holders','',m.holders),
    metric('tx','24h buys / sells',m.buys===null?'—':int(m.buys)+' / '+int(m.sells),src.buys,null,'',m.buys===null?null:m.buys+m.sells),
    metric('age','Pool age',age(m.created),src.created),
    m.onCurve?metric('curve','Bonding curve',curve===null||curve===undefined?'—':curve.toFixed(1)+'%','computed from RugCheck','curve','',curve):null);
}
function ring(value,label,tone){const s=h('div',{class:'do-ring '+(tone||''),role:'img','aria-label':label+': '+(value===null?'no score':Math.round(value))});
  s.style.setProperty('--v',value===null?0:value);s.append(h('b',{},value===null?'—':String(Math.round(value))),h('small',{},label));return s}
const row=(k,v,cls)=>h('div',{class:'do-row'},h('span',{},k),h('b',{class:cls},v));
function renderRadar(){
  const mo=C.momentum(m);
  if(!mo)fill(radar.momentum,h('p',{class:'do-empty'},'No activity statistics available for this token.'));
  else fill(radar.momentum,ring(mo.buyShare,'buy volume %'),
    row('1h vs average hour',mo.accel===null?'Too little volume':mo.accel.toFixed(1)+'×'),
    row('24h traders',int(mo.traders)),row('Liquidity, 24h',pct(mo.liqChg)),row('1h price',pct(mo.chg1),mo.chg1>0?'up':mo.chg1<0?'down':''));
  const user=sec&&sec.top10!==null;
  if(!sec||!sec.rug)fill(radar.holders,h('p',{class:'do-empty'},'Holder data unavailable.'));
  else fill(radar.holders,ring(user?sec.top10:null,'top 10 share %','warn'),
    row('Holding accounts',int((m&&m.holders)??sec.holders)),row('Largest wallet',user?sec.top1.toFixed(1)+'%':'—'),
    row('Change, 24h',pct(mo&&mo.holderChg)),row('In pools / curve',sec.poolPct===null?'—':sec.poolPct.toFixed(1)+'%'),
    h('p',{class:'do-note'},'Shares are of supply held outside pools and curve.'));
}
async function loadTrades(n){
  if(!m||!m.pool){fill(radar.whale,h('p',{class:'do-empty'},'No pool found.'));return}
  try{const r=await C.trades(m.pool,mint);if(!current(n))return;retried=0;
    const min=C.largeThreshold(m.liq),big=r.list.filter(t=>t.side&&t.usd>=min).sort((a,b)=>b.at-a.at).slice(0,5);
    fill(radar.whale,big.length?big.map(t=>h('div',{class:'do-row'},h('span',{},ext('https://solscan.io/tx/'+encodeURIComponent(t.tx),short(t.wallet)),' · '+age(t.at)+' ago'),h('b',{class:t.side==='buy'?'up':'down'},(t.side==='buy'?'Buy ':'Sell ')+usd(t.usd))))
      :h('p',{class:'do-empty'},`No swaps of ${usd(min)} or more in the recent trade feed (${r.list.length} swaps checked).`))
  }catch(e){if(!current(n))return;fill(radar.whale,h('p',{class:'do-empty'},'Trade feed unavailable right now. It will retry.'));
    if(retried!==n){retried=n;setTimeout(()=>current(n)&&loadTrades(n),20000)}}
}
function renderShield(){
  const s=C.shield(sec,m);
  const tone=s.score===null?'':s.score>=80?'ok':s.score>=60?'warn':'bad';
  fill(shieldBox,h('div',{class:'do-score'},ring(s.score,'of 100',tone),h('p',{class:tone},s.label),h('small',{},`Evidence coverage ${s.coverage}%`),h('small',{},s.at?'Checked '+clock(s.at):'')),
    h('div',{class:'do-checks'},s.checks.map(c=>{const r=c.points===null?0:c.points/c.weight*100;const bar=h('i');bar.style.width=r+'%';
      return h('details',{},h('summary',{},h('span',{},c.label),h('span',{class:c.points===null?'':c.severe?'down':''},c.value),h('span',{class:'do-meter'+(c.points===null?' unk':'')},bar)),
        h('p',{},(c.points===null?'Unknown, so left out of the score. ':`${c.points} of ${c.weight} points. `)+c.rule))}),
      s.flags.length?h('p',{class:'do-note down'},'RugCheck flags: '+s.flags.map(f=>f.name).join(', ')):h('p',{class:'do-note'},sec&&sec.rug?'RugCheck lists no flags. That is not an audit.':'RugCheck was not reachable.')));
}
async function loadChart(n){
  if(!m||!m.pool){chart.set([],tf,mint);chartMsg.textContent='No pool found for this token, so there is no price history.';chartMsg.hidden=false;return}
  const want=tf;
  try{const r=await C.candles(m.pool,want);if(!current(n)||want!==tf)return;
    chart.set(r.list,want,mint);chartMsg.hidden=r.list.length>0;chartMsg.textContent='No trades recorded for this timeframe yet.';
    chartNote.textContent=r.list.length?`${r.list.length} real candle${r.list.length>1?'s':''}; periods with no trades are not drawn. ${r.stale?'Delayed. ':''}Gold: 9-candle average (needs 9 candles). Blue: VWAP of loaded candles. Moving light is decoration.`:''
  }catch(e){if(!current(n))return;chart.set([],want,mint+'x');chartMsg.textContent='Chart history is unavailable right now. It will retry.';chartMsg.hidden=false;chartNote.textContent=''}
}
async function loadMarket(n){
  try{const x=await C.market(mint);if(!current(n))return;m=x;renderMarket();renderRadar();renderShield()}
  catch(e){if(!current(n))return;if(!m){fill(head,h('b',{},'Market data unavailable'),h('span',{},'Retrying automatically'))}else{m.stale=true;renderMarket()}}
}
async function loadSecurity(n){try{const x=await C.security(mint);if(!current(n))return;sec=x}catch(e){if(!current(n))return;sec=null}renderMarket();renderRadar();renderShield()}
async function select(next){
  mint=next;input.value='';m=null;sec=null;prevVals={};flashes={};const n=++seq;results.hidden=true;
  fill(head,h('b',{},'Loading…'),h('span',{},short(mint)));fill(metrics);fill(shieldBox,h('p',{class:'do-empty'},'Checking…'));
  for(const k of ['momentum','whale','holders'])fill(radar[k],h('p',{class:'do-empty'},'Loading…'));
  chart.set([],tf,mint+'?');chartMsg.hidden=false;chartMsg.textContent='Loading price history…';
  loadSecurity(n);await loadMarket(n);if(!current(n))return;loadChart(n);loadTrades(n)
}
async function loadPulse(){const p=await C.pulse();
  fill(radar.pulse,p.items.length?p.items.map(i=>h('div',{class:'do-row'},h('span',{},h('small',{},i.kind+' · '+i.source),
      i.link?ext(i.link,i.title):i.mint&&C.isAddress(i.mint)?h('button',{type:'button',class:'do-link',onclick:()=>{select(i.mint);form.scrollIntoView()}},i.title):i.title),
    i.change!==undefined&&i.change!==null?h('b',{class:i.change>0?'up':'down'},pct(i.change)+' '+i.window):h('b',{},i.date?new Date(i.date).toLocaleDateString('en-US',{month:'short',day:'numeric'}):''))):h('p',{class:'do-empty'},'Market pulse sources are unavailable.'),
    p.items.length?h('p',{class:'do-note'},'Third-party trends, not endorsements or recommendations.'+(p.failed?' Some sources did not respond.':'')):null)
}
async function scan(){
  const a=wInput.value.trim();
  if(!C.isAddress(a)){fill(wOut,h('p',{class:'do-empty down'},'Enter a valid public Solana address. Never enter a private key or seed phrase.'));if(a.length>50||a.split(/\s+/).length>8)wInput.value='';return}
  fill(wOut,h('p',{class:'do-empty'},'Reading public data…'));
  try{const w=await C.wallet(a),list=(t,l)=>l.length?h('details',{},h('summary',{},h('span',{},t),h('span',{},String(l.length))),h('p',{},l.slice(0,25).map(x=>`${x.symbol} ${x.value===null?'(no price)':usd(x.value)}`).join(' · '))):row(t,'0');
    fill(wOut,h('div',{class:'do-metrics'},
        metric('wsol','SOL balance',w.sol.toFixed(4),'Solana RPC'),metric('wtot','Estimated value',usd(w.total),`${w.priceable} of ${w.tokens.length} tokens priced`),
        metric('wrent','Recoverable rent (est.)',w.rent.toFixed(4)+' SOL',w.solPrice?'≈ '+usd(w.rent*w.solPrice):'','rent'),
        metric('wtop','Largest position',w.topShare===null?'—':w.topShare.toFixed(0)+'%','of priced value')),
      row('Token holdings',String(w.tokens.length)),row('Empty token accounts',String(w.zero)),row('  likely closable by owner',String(w.closable)),
      w.blocked?row('  not closable (frozen, fees or other authority)',String(w.blocked)):null,w.review?row('  need review',String(w.review)):null,
      list('Tokens under $1',w.small),list('Unpriced tokens',w.unpriced),list('Possibly unsolicited — do not interact',w.suspicious),
      h('p',{class:'do-note'},'Low-value tokens are not recoverable SOL: selling them needs a market and fees. Estimates only; nothing was signed or changed.'))
  }catch(e){fill(wOut,h('p',{class:'do-empty down'},'Could not read this wallet right now. Try again in a minute.'))}
}
form.addEventListener('submit',async e=>{e.preventDefault();const q=input.value.trim();if(!q)return;
  if(C.isAddress(q)){select(q);return}
  results.hidden=false;fill(results,h('p',{class:'do-empty'},'Searching…'));
  try{const l=await C.search(q);fill(results,l.length?l.map(t=>h('button',{type:'button',onclick:()=>{select(t.address);input.value=''}},h('span',{},h('b',{},t.symbol),' '+t.name,t.address===C.OFFICIAL?h('em',{class:'ok'},' Official $DUST'):null),h('small',{},short(t.address)+' · market cap '+usd(t.mcap)+' · liquidity '+(t.liq?usd(t.liq):'not reported')))):h('p',{class:'do-empty'},'No Solana token found. Try the contract address.'),
      l.length?h('p',{class:'do-note'},'Names and symbols can be copied. Check the contract.'):null)}
  catch(err){fill(results,h('p',{class:'do-empty'},'Search is unavailable right now. Paste a contract address instead.'))}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')results.hidden=true});
document.addEventListener('click',e=>{if(!form.contains(e.target))results.hidden=true});

/* ---- start only when near the screen; pause when hidden or off screen ---- */
let started=false;
const live=()=>visible&&!document.hidden;
new IntersectionObserver(es=>{visible=es[0].isIntersecting;root.classList.toggle('idle',!visible);
  if(visible&&!started){started=true;select(mint);loadPulse();
    timers=[setInterval(()=>live()&&loadMarket(seq),20000),setInterval(()=>live()&&loadChart(seq),45000),setInterval(()=>live()&&loadTrades(seq),90000),
      setInterval(()=>live()&&loadSecurity(seq),200000),setInterval(()=>live()&&loadPulse(),300000)]}},{rootMargin:'300px'}).observe(root);
})();
