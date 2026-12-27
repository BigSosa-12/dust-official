/* DUST OS terminal UI. External text is only ever inserted as text, never as HTML. */
(()=>{
const C=window.DustCore,root=document.getElementById('terminal');if(!C||!root)return;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const h=(tag,attrs={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs||{})){if(v===null||v===undefined||v===false)continue;
  if(k==='class')e.className=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v)}
  e.append(...kids.flat(Infinity).filter(k=>k!==null&&k!==undefined&&k!==false));return e};
const fill=(e,...kids)=>{e.replaceChildren(...kids.flat(Infinity).filter(k=>k!==null&&k!==undefined&&k!==false));return e};
const NS='http://www.w3.org/2000/svg';
const s=(tag,attrs={})=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e};
const has=n=>n!==null&&n!==undefined&&!Number.isNaN(n);
const usd=n=>!has(n)?'—':n>=1e12?'$'+(n/1e12).toFixed(2)+'T':n>=1e9?'$'+(n/1e9).toFixed(2)+'B':n>=1e6?'$'+(n/1e6).toFixed(2)+'M':n>=1e3?'$'+(n/1e3).toFixed(2)+'K':'$'+n.toFixed(2);
const int=n=>!has(n)?'—':Math.round(n).toLocaleString('en-US');
const pct=(n,d=1)=>!has(n)?'—':(n>0?'+':'')+n.toFixed(d)+'%';
const tone=n=>!has(n)||n===0?'':n>0?'up':'down';
const arrow=n=>!has(n)||n===0?'•':n>0?'▲':'▼';
const short=a=>a.slice(0,4)+'…'+a.slice(-4);
const ago=t=>{if(!t)return '—';const m=(Date.now()-t)/6e4;return m<1?'just now':m<60?Math.round(m)+' min ago':m<2880?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
const age=t=>{if(!t)return '—';const x=(Date.now()-t)/36e5;return x<1?Math.max(1,Math.round(x*60))+' min':x<48?Math.round(x)+' h':Math.round(x/24)+' d'};
const clock=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit'});
const ext=(href,text,cls)=>h('a',{href,target:'_blank',rel:'noopener noreferrer',class:cls},text);
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('dustos.'+k));return v??d}catch(e){return d}},set(k,v){try{localStorage.setItem('dustos.'+k,JSON.stringify(v))}catch(e){}}};

const LEARN={
 price:['Price','The latest price reported for this asset. Thin markets can move a lot on one small trade.'],
 mcap:['Market cap','Price × circulating supply, as the source reports it. It is not money held anywhere. Many new tokens do not report it.'],
 fdv:['FDV','Fully diluted value: price × total supply.'],
 liq:['Liquidity','Value in the trading pool. Low liquidity means selling can move the price sharply.'],
 holders:['Holders','Accounts holding the token. One person can own many, and pools or curves can be counted.'],
 curve:['Bonding curve','Pump.fun sells the first tokens along a price curve. At 100% the token moves to a regular pool.'],
 shield:['How DUST Shield scores','Seven checks, same weights for every token, including $DUST. Contract checks (40 points) look for powers the creator still holds. Maturity checks (60 points) measure concentration, liquidity, holders and history. A young token can score low on maturity without having a harmful contract. Unknown checks are left out. There is no score under 70% coverage, or if the mint, freeze, concentration or liquidity evidence is missing. An active mint or freeze authority or a restrictive extension caps the score at 40. It is not an audit.'],
 radar:['Radar meters','Buy share: buy swaps as a share of all swaps in 24 h. Momentum: last hour volume against the 24 h hourly average (needs $1,000 daily volume). Swaps per trader: a high number can mean a few wallets trading repeatedly; it is not proof. Breakout: last close above the prior 20 highs with at least twice their average volume.'],
 momentum:['Momentum','Price change over one hour, last-hour volume against the 24-hour hourly average (needs $1,000 daily volume), and unique buyers in 15 minutes against the hourly pace (needs 8 buyers).'],
 breakout:['Breakout','Met when the last candle closes above the highest price of the prior 20 and has at least twice their average volume. It says nothing about what happens next.'],
 flow:['Accumulation or distribution','Chaikin money flow over the last 20 candles: where each candle closed inside its range, weighted by volume. +0.10 or more is labeled accumulation, -0.10 or less distribution. Needs 10 candles with volume.'],
 organic:['Organic activity','Read from recent swaps: how many wallets traded, how much of the volume the three busiest made, and how many both bought and sold. A few wallets doing most of the volume is a warning sign, not proof of fake activity.'],
 liqx:['Liquidity intelligence','Liquidity against fully diluted value shows how deep the exit is. Volume against liquidity shows turnover. History is only what this device has observed.'],
 dist:['Ownership','Shares of total supply from RugCheck top holders: pools and curve, the largest wallet, the next nine, and everyone else.'],
 narr:['Narrative tag','A keyword match on the token name, plus CoinGecko categories when the token is listed there. It is a label, not analysis.'],
 fingerprint:['Wallet behaviour','Groups the recent swap feed by wallet: repeat buyers, repeat sellers, two-way traders. This covers only recent swaps in one pool; it does not identify who owns a wallet, and transfers between wallets are not included.'],
 micro:['Micro-cap acceleration','From trending Solana pools: value under $1M, liquidity $10K or more, 30+ buys in an hour and more buys than sells, last-hour volume at least twice the daily average. Thresholds are untested. Most such tokens lose value.'],
 wallet:['Wallet safety','Only paste a public address. Never paste a private key or seed phrase. Nothing here connects, signs or sends.']};
function info(id){const [title,text]=LEARN[id];const box=h('span',{class:'do-learn',hidden:true},h('b',{},title+'. '),text);
  const b=h('button',{type:'button',class:'do-i','aria-label':'Explain '+title,'aria-expanded':'false',onclick:()=>{box.hidden=!box.hidden;b.setAttribute('aria-expanded',String(!box.hidden))}},'i');return [b,box]}

/* ---- small visuals ---- */
let gid=0;
function spark(values,{w=120,ht=34,cls='',color}={}){
  const svg=s('svg',{viewBox:`0 0 ${w} ${ht}`,preserveAspectRatio:'none',class:'do-spark '+cls,'aria-hidden':'true'});
  if(!values||values.length<2)return svg;
  const lo=Math.min(...values),hi=Math.max(...values),span=hi-lo||1,pts=values.map((v,i)=>[i/(values.length-1)*w,ht-3-(v-lo)/span*(ht-6)]);
  const col=color||(values[values.length-1]>=values[0]?'#14f195':'#ff3d5a'),id='dg'+(gid++),d='M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L');
  const grad=s('linearGradient',{id,x1:0,y1:0,x2:0,y2:1});grad.append(s('stop',{offset:0,'stop-color':col,'stop-opacity':.42}),s('stop',{offset:1,'stop-color':col,'stop-opacity':0}));
  const line=s('path',{d,fill:'none',stroke:col,'stroke-width':1.7,'vector-effect':'non-scaling-stroke'});line.style.filter=`drop-shadow(0 0 4px ${col})`;
  svg.append(grad,s('path',{d:d+`L${w} ${ht}L0 ${ht}Z`,fill:`url(#${id})`}),line,s('path',{d,class:'do-travel',pathLength:100,fill:'none','vector-effect':'non-scaling-stroke'}));
  return svg}
function bars(values){const box=h('span',{class:'do-mbars','aria-hidden':'true'}),max=Math.max(...values)||1;
  for(const v of values){const i=h('i');i.style.height=Math.max(6,v/max*100)+'%';box.append(i)}return box}
function meter(pctValue,cls){const i=h('i');i.style.width=Math.max(0,Math.min(100,pctValue||0))+'%';return h('span',{class:'do-meter '+(cls||'')+(has(pctValue)?'':' unk')},i)}
function ring(value,label,cls,text){const e=h('div',{class:'do-ring '+(cls||''),role:'img','aria-label':label+': '+(has(value)?(text||Math.round(value)):'unavailable')});
  e.style.setProperty('--v',has(value)?Math.max(0,Math.min(100,value)):0);e.append(h('b',{},has(value)?(text||String(Math.round(value))):'—'),h('small',{},label));return e}
/* count from the previous verified value to the new one */
function tween(el,from,to,format){if(still||!has(from)){el.textContent=format(to);return}
  const t0=performance.now();const step=t=>{const k=Math.min(1,(t-t0)/800),q=1-Math.pow(1-k,3);el.textContent=format(k<1?from+(to-from)*q:to);if(k<1&&el.isConnected)requestAnimationFrame(step)};requestAnimationFrame(step)}
function energy(el,up){el.classList.remove('rise','fall');void el.offsetWidth;el.classList.add(up?'rise':'fall');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('rise','fall'),3200)}

/* ---- layout ---- */
const trendMeta=h('small',{class:'do-note'}),strip=h('div',{class:'do-strip',role:'list',tabindex:'0','aria-label':'Top 10 trending cryptocurrencies'});
const input=h('input',{class:'do-input',type:'search',placeholder:'Search a Solana token or paste a contract',autocomplete:'off',spellcheck:'false','aria-label':'Search Solana tokens'});
const results=h('div',{class:'do-results',hidden:true});
const form=h('form',{class:'do-search',role:'search'},input,h('button',{class:'do-go',type:'submit'},'Search'),results);
const head=h('div',{class:'do-token'});
const tfBar=h('div',{class:'do-tfs',role:'group','aria-label':'Candle interval'});
const rangeBar=h('div',{class:'do-tfs do-range',role:'group','aria-label':'Visible date range'});
const chartBox=h('div',{class:'do-chart'}),loader=h('div',{class:'do-loading',hidden:true},h('i'),h('p')),embed=h('div',{class:'do-embed',hidden:true});
const status=h('p',{class:'do-status','aria-live':'polite'}),chartNote=h('p',{class:'do-note'});
const metrics=h('div',{class:'do-metrics'});
const meters=h('div',{class:'do-meters'}),facts=h('div',{class:'do-facts'}),stream=h('ol',{class:'do-stream'});
const groups={};for(const [k,title,learn] of [['mom','Momentum','momentum'],['flow','Flow and activity','organic'],['liq','Liquidity','liqx'],['own','Holders','dist']])
  {groups[k]=h('div');facts.append(h('div',{class:'do-group'},h('h4',{},title,info(learn)),groups[k]))}
const walletsBox=h('div',{class:'do-prints'}),narrBox=h('div',{class:'do-narr'});
const shieldBox=h('div',{class:'do-shield'});
const wInput=h('input',{class:'do-input',placeholder:'Paste a public wallet address',autocomplete:'off',spellcheck:'false','aria-label':'Public Solana wallet address'});
const rInput=h('input',{class:'do-input',type:'password',placeholder:'https:// your own Solana RPC URL',autocomplete:'off',spellcheck:'false','aria-label':'Your own Solana RPC endpoint (optional)'});
const wOut=h('div',{class:'do-wallet','aria-live':'polite'}),watchBox=h('div',{class:'do-watch'});
const sources=h('p',{class:'do-note do-src'},ext('https://www.coingecko.com','Data provided by CoinGecko'),' · ',ext('https://www.geckoterminal.com','On-chain data powered by GeckoTerminal'),' · ',ext('https://rugcheck.xyz','RugCheck'),' · Solana public RPC · solana.com. Read-only. Not financial advice.');
const rail=h('nav',{class:'do-rail','aria-label':'Official $DUST links'},h('span',{},'$DUST'),
  [['pump','Pump.fun','https://pump.fun/coin/'],['dex','DEX Screener','https://dexscreener.com/solana/'],['gmgn','GMGN','https://gmgn.ai/sol/token/'],['scan','Solscan','https://solscan.io/token/'],['rug','RugCheck','https://rugcheck.xyz/tokens/']]
    .map(([k,label,base])=>h('a',{class:'r-'+k,href:base+C.OFFICIAL,target:'_blank',rel:'noopener'},label)));
const art=window.DustArt,globe=art.globe(),vault=art.vault();
const feedLine=h('p',{class:'do-feed','data-s':'connecting','aria-live':'off'},h('i'),h('span',{},'Connecting to the Solana live feed…')),flowLine=h('p',{class:'do-flow'});
const globeBox=h('section',{class:'do-globe'},globe.el,feedLine,flowLine);
const vaultNote=h('p',{},'Scan a public wallet above and the vault opens with the reading. Tap the vault to look inside. It never asks you to connect or sign.');
const vaultBox=h('section',{class:'do-vault'},vault.el,vaultNote);
const zone=(title,id,...kids)=>h('section',{class:'do-zone'},h('h3',{},title,id?info(id):null),...kids);
fill(root,
  h('p',{class:'kicker'},'DUST OS'),h('h2',{},'DUST Intelligence'),
  h('div',{class:'do-shell'},...[1,2,3].map(i=>h('i',{class:'do-smoke s'+i,'aria-hidden':'true'})),
    h('div',{class:'do-trend'},h('div',{class:'do-trendhead'},h('h3',{},h('i',{class:'do-live'}),'Top 10 trending'),trendMeta),strip),
    form,head,
    h('div',{class:'do-chartrow'},h('div',{class:'do-chartwrap'},h('div',{class:'do-bar'},tfBar,rangeBar,h('div',{class:'do-zoom'},h('button',{type:'button','aria-label':'Zoom in',onclick:()=>chart.zoom(1/1.3)},'+'),h('button',{type:'button','aria-label':'Zoom out',onclick:()=>chart.zoom(1.3)},'−'))),
      h('div',{class:'do-stage'},chartBox,loader,embed),status,chartNote),rail),
    metrics,
    globeBox,
    zone('Intelligence Radar','radar',meters,narrBox,facts,walletsBox,stream),
    zone('DUST Shield','shield',shieldBox),
    zone('Wallet Intelligence','wallet',
      h('form',{class:'do-search',onsubmit:e=>{e.preventDefault();scan()}},wInput,h('button',{class:'do-go',type:'submit'},'Scan')),
      h('details',{class:'do-own'},h('summary',{},'Show token holdings and recoverable rent'),
        h('p',{class:'do-note'},'Free public nodes do not allow token lists from a web page. To see them, paste an RPC URL from your own provider account. It stays in this browser tab only and is used only to read. Then press Scan.'),rInput),
      wOut,watchBox),
    vaultBox,
    sources));
const chart=window.DustChart(chartBox);

/* ---- state ---- */
const OFFICIAL={type:'sol',mint:C.OFFICIAL};
/* the terminal opens on Solana; $DUST is one tap away */
const HOME={type:'coin',id:'solana',home:true};
let solpool=store.get('solpool',{pool:'Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE',dex:'orca'});
let cur=HOME,micros=[],tf=store.get('tf','15m'),m=null,sec=null,candlesNow=null,tradeList=null,trend=null,newsList=[],seq=0,visible=false,started=false,retry=0,retryT=0;
const cur_=n=>n===seq,live=()=>visible&&!document.hidden;
const target=()=>cur.home&&solpool?{pool:solpool.pool}:cur.type==='coin'?{coin:cur.id}:{pool:cur.pool||(m&&m.pool)||(cur.mint===C.OFFICIAL?C.OFFICIAL_POOL:null)};

/* ---- interval and range are separate controls ---- */
const ALL_TF=Object.keys(C.TF);
for(const k of ALL_TF)tfBar.append(h('button',{type:'button','data-tf':k,onclick:()=>setTf(k)},k));
for(const [k,ms] of [['24H',864e5],['7D',6048e5],['All',0]])rangeBar.append(h('button',{type:'button','aria-pressed':'false',onclick:e=>{chart.range(ms);for(const b of rangeBar.children)b.setAttribute('aria-pressed',String(b===e.target))}},k));
function paintTf(){const ok=C.supported(target()),coinFeed=!!target().coin;if(!ok.includes(tf))tf=coinFeed?'30m':'15m';
  for(const b of tfBar.children){const on=ok.includes(b.dataset.tf);b.disabled=!on;b.title=on?b.dataset.tf+' candles':'Not available for this asset from the free source';b.setAttribute('aria-pressed',String(b.dataset.tf===tf))}
  tfBar.querySelector('[data-tf="30m"]').hidden=!coinFeed;
  for(const k of ['1m','5m','15m'])tfBar.querySelector(`[data-tf="${k}"]`).hidden=coinFeed}
function setTf(k){tf=k;store.set('tf',k);for(const b of rangeBar.children)b.setAttribute('aria-pressed','false');paintTf();resetChart();loadChart(seq)}

/* ---- chart: saved copy first, then refresh; never blank a good chart ---- */
function showLoading(text){loader.hidden=false;loader.lastChild.textContent=text}
function showCandles(r){candlesNow=r.list;chart.set(r.list,tf,(cur.mint||cur.id));loader.hidden=true;embed.hidden=true;fill(embed);
  status.className='do-status'+(r.stale?' stale':'');status.textContent=r.stale?`Saved chart from ${clock(r.at)} · checking for new data`:`Live source · updated ${clock(r.at)}`;
  chartNote.textContent=r.list.length?`${r.list.length} real ${tf} candle${r.list.length>1?'s':''}. Periods with no trades are not drawn. ${r.list.length>=9?'Gold: 9-candle average. ':r.list.length>1?'Gold: line through closing prices. ':''}${r.list.length>=21?'Violet: 21-candle average. ':r.list.length>1?'Violet: candle midpoints. ':''}${r.list[0].v!==null?'Blue: VWAP of loaded candles. ':'No volume bars: the coin feed does not include them. '}${cur.home&&solpool?`Candles: the SOL/USDC pool on ${solpool.dex} (GeckoTerminal). 24h volume and starting price: CoinGecko. `:''}The newest candle and price follow the chain when the live indicator under the globe is green. Moving light is decoration.`:'';
  renderVisuals()}
function resetChart(){candlesNow=null;chart.set([],tf,'');chartNote.textContent='';status.textContent='';embed.hidden=true;fill(embed);
  const saved=target().pool||target().coin?C.peekCandles(target(),tf):null;
  if(saved&&saved.list.length)return showCandles(saved);
  const built=fromFiner(tf);if(built){showCandles(built);status.textContent='Built from shorter candles · loading the full history'}else showLoading('Loading real price history…')}
function fromFiner(want){const t=target();if(!t.pool&&!t.coin)return null;
  for(const k of ['1H','30m','15m','5m','1m']){if(C.TF[k]>=C.TF[want]||!C.supported(t).includes(k))continue;
    const s=C.peekCandles(t,k);if(s&&s.list.length)return {...s,list:C.aggregate(s.list,C.TF[want])}}
  return null}
function fallback(){const t=target();if(!t.pool||!embed.hidden)return;
  fill(embed,h('iframe',{title:'GeckoTerminal price chart',src:`https://www.geckoterminal.com/solana/pools/${encodeURIComponent(t.pool)}?embed=1&info=0&swaps=0`,loading:'lazy',sandbox:'allow-scripts allow-same-origin allow-popups',referrerpolicy:'no-referrer'}));
  embed.hidden=false;loader.hidden=true;status.className='do-status stale';status.textContent='Showing GeckoTerminal’s own embedded chart while our data feed recovers'}
async function loadChart(n){
  const t=target(),want=tf;clearTimeout(retryT);
  if(!t.coin&&!t.pool){showLoading('No pool found for this token, so there is no price history.');return}
  try{const r=await C.candles(t,want);if(!cur_(n)||want!==tf)return;
    if(!r.list.length){if(!candlesNow)showLoading('No trades recorded for this interval yet.');return}
    showCandles(r);if(last&&t.pool===last.pool&&Date.now()-last.at<60000)liveCandle(last.price,Date.now());if(r.stale)again(n);else{retry=0;prefetch(n,t)}}
  catch(e){if(!cur_(n)||want!==tf)return;
    if(candlesNow){status.className='do-status stale';status.textContent='Source busy · keeping the last chart · retrying'}else{showLoading('The data source is busy. Retrying automatically…');fallback()}
    again(n)}
}
/* fetch the other intervals quietly so a tap paints at once */
let warmed='';
function prefetch(n,t){const id=n+':'+(t.pool||t.coin);if(warmed===id)return;warmed=id;
  for(const k of ['1H','1D'])if(k!==tf&&C.supported(t).includes(k)&&!(t.coin?['1m','5m','15m']:['30m']).includes(k))C.candles(t,k,8).catch(()=>{})}
function again(n){clearTimeout(retryT);retryT=setTimeout(()=>cur_(n)&&loadChart(n),Math.min(60000,6000*2**retry++))}

/* ---- metrics: persistent tiles so numbers can move ---- */
const tiles=new Map();
function tile(key,label,raw,format,{src='',learn,cls='',viz}={}){
  let t=tiles.get(key);
  if(!t){const b=h('b'),small=h('small'),vz=h('div',{class:'do-viz'}),el=h('div',{class:'do-metric m-'+key},h('span',{},label,learn?info(learn):null),b,small,vz);
    t={el,b,small,vz,raw:null};tiles.set(key,t);metrics.append(el)}
  t.b.className=cls+(t.b.classList.contains('rise')?' rise':t.b.classList.contains('fall')?' fall':'');
  if(!has(raw)){t.b.textContent='—';t.small.textContent='Not reported';t.raw=null}
  else{t.small.textContent=src;
    if(t.raw===null)t.b.textContent=format(raw);
    else if(raw!==t.raw&&format(raw)!==format(t.raw)){const up=raw>t.raw;tween(t.b,t.raw,raw,format);energy(t.b,up);
      if(key==='price'&&Math.abs(raw/t.raw-1)>=.03){energy(metrics,up);energy(chartBox,up)}}
    t.raw=raw}
  if(viz!==undefined)fill(t.vz,viz)}
const price=v=>chart.fmt(v);
function renderHead(){
  if(!m){fill(head,h('b',{},'Loading…'),h('span',{},cur.type==='coin'?cur.id:short(cur.mint)),backButton());return}
  const official=m.mint===C.OFFICIAL,dusty=!official&&/dust/i.test(m.symbol+' '+m.name);
  fill(head,m.image?h('img',{src:m.image,alt:'',width:30,height:30,referrerpolicy:'no-referrer'}):null,h('b',{},m.name),
    h('span',{},'$'+m.symbol+(m.mint?' · '+short(m.mint):m.rank?' · market cap rank '+m.rank:'')),
    official?h('em',{class:'ok'},'Official $DUST contract'):dusty?h('em',{class:'bad'},'Not the official $DUST'):h('em',{},m.kind==='coin'?'Listed coin':'Third-party token'),
    h('span',{class:'do-fresh'+(m.stale?' stale':'')},(m.stale?'Saved ':'Updated ')+clock(m.at)),backButton())}
function backButton(){return h('span',{class:'do-jump'},cur.home?null:h('button',{type:'button',class:'do-back',onclick:()=>select(HOME)},'↩ Back to Solana'),
  cur.mint===C.OFFICIAL?null:h('button',{type:'button',class:'do-back do-dustbtn',onclick:()=>select(OFFICIAL)},'$DUST chart'))}
function renderMarket(){
  renderHead();if(!m)return;
  const src=m.kind==='coin'?'CoinGecko':'GeckoTerminal',lsrc=m.live?'Live chain':src,closes=candlesNow&&candlesNow.length>1?candlesNow.slice(-48).map(c=>c.c):m.spark,vols=candlesNow&&candlesNow[0]&&candlesNow[0].v!==null?candlesNow.slice(-24).map(c=>c.v):null;
  tile('price','Price',m.price,price,{src:lsrc,learn:'price',viz:closes?spark(closes):null});
  tile('chg','24h change',m.chg24,pct,{src:m.live?'from live price':src,cls:tone(m.chg24),viz:has(m.chg1)?h('span',{class:'do-pill '+tone(m.chg1)},arrow(m.chg1)+' '+pct(m.chg1)+' in 1h'):null});
  tile('vol','24h volume',m.vol24,usd,{src,viz:vols&&vols.length>1?bars(vols):null});
  tile('mcap','Market cap',m.mcap,usd,{src:m.live?'from live price':src,learn:'mcap'});
  tile('fdv','FDV',m.fdv,usd,{src:m.live?'from live price':src,learn:'fdv'});
  if(m.kind==='coin'){
    const lo=has(m.low)?Math.min(m.low,m.price):null,hi=has(m.high)?Math.max(m.high,m.price):null,pos=hi>lo?(m.price-lo)/(hi-lo)*100:null;
    tile('range','Position in 24h range',pos,v=>v.toFixed(0)+'%',{src:has(pos)?usd(lo)+' – '+usd(hi):'',viz:meter(pos)});
  }else{
    const holders=sec&&sec.holders,n=has(m.buys)?m.buys+m.sells:null;
    tile('liq','Liquidity',m.liq,usd,{src,learn:'liq'});
    tile('holders','Holders',holders,int,{src:'RugCheck',learn:'holders'});
    tile('tx','24h swaps',n,int,{src:has(n)?int(m.buys)+' buys · '+int(m.sells)+' sells':'',viz:has(n)&&n?meter(m.buys/n*100,'split'):null});
    tile('age','Pool age',m.created,age,{src});
    if(m.onCurve){const c=sec&&sec.curve;tile('curve','Bonding curve',c,v=>v.toFixed(1)+'%',{src:'computed from RugCheck',learn:'curve',viz:meter(c,'gold')})}
  }
}
function renderVisuals(){if(m)renderMarket();renderRadar()}

/* ---- radar: meters plus one stream of verified events ---- */
const seen=new Set();
function renderRadar(){
  if(!m){fill(meters);for(const g of Object.values(groups))fill(g);fill(narrBox);factSig="";return renderStream()}
  if(m.kind==='coin'){
    const turn=has(m.vol24)&&m.mcap?m.vol24/m.mcap*100:null,pos=has(m.high)&&m.high>m.low?(m.price-m.low)/(m.high-m.low)*100:null;
    fill(meters,ring(pos,'of 24h range'),ring(has(turn)?Math.min(100,turn*5):null,'volume / cap',null,has(turn)?turn.toFixed(1)+'%':null),ring(has(m.chg1)?50+Math.max(-50,Math.min(50,m.chg1*10)):null,'1h move',tone(m.chg1)==='down'?'bad':'ok',pct(m.chg1)));
  }else{
    const mo=C.momentum(m),top=sec&&sec.top10;
    fill(meters,ring(mo&&mo.buyShare,'buy share %',mo&&mo.buyShare>=50?'ok':'bad'),
      ring(mo&&has(mo.accel)?Math.min(100,mo.accel/3*100):null,'momentum',null,mo&&has(mo.accel)?mo.accel.toFixed(1)+'×':null),
      ring(top,'top 10 share %','warn'));
  }
  renderFacts();renderPrints();renderStream()
}
const row=(k,v,cls,learn)=>h('div',{class:'do-row'},h('span',{},k,learn?info(learn):null),h('b',{class:cls},v));
let factSig='';
function renderFacts(){
  const coin=m.kind==='coin',br=C.breakout(candlesNow),mo=C.momentum(m),fl=C.flow(candlesNow),w=tradeList?C.wallets(tradeList):null,ba=C.buyerAccel(m);
  const hist=m.mint?store.get('holders.'+m.mint,[]):[],liqH=m.mint?store.get('liq.'+m.mint,[]):[],tag=C.narrative(m.name,m.symbol),cats=cur.cats||[];
  const sig=JSON.stringify([m.symbol,tf,br,fl,w&&[w.count,w.net,w.top3],ba,m.chg1,m.liq,m.fdv,m.vol24,mo,hist.length,liqH.length,sec&&[sec.top10,sec.poolPct],cats]);
  if(sig===factSig)return;factSig=sig;
  fill(narrBox,h('span',{class:'do-tagl'},'Narrative',info('narr')),tag||cats.length?[tag,...cats].filter(Boolean).map(t=>h('span',{class:'do-chip'},t)):h('span',{class:'do-chip mute'},'No tag'));
  fill(groups.mom,row('Price, 1h',pct(m.chg1),tone(m.chg1)),coin?null:row('Volume pace vs daily',mo&&has(mo.accel)?mo.accel.toFixed(1)+'×':'Too little volume',mo&&mo.accel>=2?'up':''),
    coin?null:row('Buyer pace, 15m',has(ba)?ba.toFixed(1)+'×':'Too few buyers',ba>=2?'up':''),
    row(`Breakout (${tf})`,br.state==='yes'?'Condition met':br.state==='no'?'Not met':`Needs 21 candles (${br.have})`,br.state==='yes'?'up':'','breakout'));
  if(coin){fill(groups.flow,row('Accumulation / distribution',fl.state==='short'?(candlesNow&&candlesNow[0]&&candlesNow[0].v===null?'Needs volume data':`Needs 10 candles (${fl.have})`):`${fl.state} (${fl.value>0?'+':''}${fl.value.toFixed(2)})`,fl.state==='Accumulation'?'up':fl.state==='Distribution'?'down':'','flow'),
      w&&w.count?[row('Net swap flow, one pool',(w.net>=0?'+':'−')+usd(Math.abs(w.net)),tone(w.net)),row('Wallets in recent swaps',String(w.count)),row('Top 3 wallets’ share of volume',w.top3.toFixed(0)+'%')]:null);
    fill(groups.liq,row('Volume / market cap',has(m.vol24)&&m.mcap?pct(m.vol24/m.mcap*100).replace('+',''):'—'));fill(groups.own,row('Holder data',cur.home?'Not tracked for SOL':'Solana tokens only'));return}
  fill(groups.flow,row('Accumulation / distribution',fl.state==='short'?`Needs 10 candles (${fl.have})`:`${fl.state} (${fl.value>0?'+':''}${fl.value.toFixed(2)})`,fl.state==='Accumulation'?'up':fl.state==='Distribution'?'down':'','flow'),
    row('Net swap flow, recent',w&&w.count?(w.net>=0?'+':'−')+usd(Math.abs(w.net)):'—',w&&w.count?tone(w.net):''),
    row('Wallets in recent swaps',w?String(w.count):'—'),row('Top 3 wallets’ share of volume',w&&w.count?w.top3.toFixed(0)+'%':'—',w&&w.count>3&&w.top3>60?'down':''),
    row('Two-way traders',w&&w.count?w.twoWay.toFixed(0)+'%':'—'),row('Swaps per trader, 24h',mo&&has(mo.perTrader)?mo.perTrader.toFixed(1):'—'));
  const since=(list,now,f)=>list.length>1?`${f(list[0].h)} → ${f(now)} since ${ago(list[0].t)}`:list.length?'Tracking since '+ago(list[0].t):'—';
  fill(groups.liq,row('Liquidity / FDV',has(m.liq)&&m.fdv?(m.liq/m.fdv*100).toFixed(1)+'%':'—'),row('24h volume / liquidity',has(m.vol24)&&m.liq?(m.vol24/m.liq).toFixed(2)+'×':'—'),
    row('Pools found',String(m.pools||1)),row('Liquidity history (this device)',has(m.liq)?since(liqH,m.liq,usd):'—'));
  let dist=null;
  if(sec&&sec.top10!==null&&sec.poolPct!==null){const free=(100-sec.poolPct)/100,parts=[['Pools / curve',sec.poolPct,'#38c6ff'],['Largest wallet',sec.top1*free,'#ff9d5c'],['Next 9',(sec.top10-sec.top1)*free,'#f2cf72'],['Others',(100-sec.top10)*free,'#14f195']].map(p=>[p[0],Math.max(0,p[1]),p[2]]);
    dist=h('div',{class:'do-dist'},h('div',{class:'bar',role:'img','aria-label':parts.map(p=>p[0]+' '+p[1].toFixed(0)+'%').join(', ')},parts.map(p=>{const e=h('i');e.style.width=p[1]+'%';e.style.background=p[2];return e})),
      h('p',{},parts.map(p=>{const d=h('em');d.style.background=p[2];return h('span',{},d,p[0]+' '+p[1].toFixed(0)+'%')})))}
  fill(groups.own,dist||row('Ownership','Unavailable'),row('Holder count history (this device)',sec&&has(sec.holders)?since(hist,sec.holders,int):'—'),
    row('Top-10 share history (this device)',hist.length>1&&has(hist[0].t10)&&sec&&has(sec.top10)?`${hist[0].t10.toFixed(0)}% → ${sec.top10.toFixed(0)}%`:'—'))
}
let printSig='';
function renderPrints(){
  const w=m&&(m.kind!=='coin'||cur.home)&&tradeList?C.wallets(tradeList):null,watch=store.get('watch',[]),sig=w?w.list.slice(0,6).map(x=>x.wallet+x.volume.toFixed(2)).join()+watch.length:'';
  if(sig===printSig)return;printSig=sig;
  if(!w||!w.count){fill(walletsBox);return}
  const open=walletsBox.querySelector('details')?.open;
  const d=h('details',{},h('summary',{},h('span',{},'Wallet behaviour in recent swaps'),h('span',{class:'do-chip'},String(w.count)+' wallets')),info('fingerprint'),
    w.list.slice(0,6).map(x=>{const on=watch.some(a=>a.a===x.wallet);return h('div',{class:'do-row'},h('span',{},ext('https://solscan.io/account/'+encodeURIComponent(x.wallet),short(x.wallet)),' · '+x.tag+` · ${x.buys}B / ${x.sells}S`),
      h('b',{class:tone(x.net)},(x.net>=0?'+':'−')+usd(Math.abs(x.net))),
      h('button',{type:'button',class:'do-track','aria-pressed':String(on),onclick:()=>{toggleTrack(x.wallet);printSig='';renderPrints();renderStream()}},on?'Tracking':'Track'))}));
  d.open=!!open;fill(walletsBox,d)
}
function toggleTrack(a){const l=store.get('watch',[]);store.set('watch',l.some(x=>x.a===a)?l.filter(x=>x.a!==a):[...l,{a,sol:null,first:null}].slice(-8));renderWatch()}
function events(){
  const e=[],br=C.breakout(candlesNow),mo=m&&C.momentum(m),now=Date.now();
  if(m&&br.state==='yes')e.push({k:'br'+m.symbol+tf+candlesNow[candlesNow.length-1].t,p:0,kind:'Breakout',title:`${m.symbol} closed above its prior 20 ${tf} highs`,at:candlesNow[candlesNow.length-1].t,v:'▲',c:'up'});
  if(mo&&mo.accel>=2)e.push({k:'mo'+m.symbol,p:0,kind:'Momentum',title:`${m.symbol} last-hour volume is ${mo.accel.toFixed(1)}× its daily average`,at:m.at,v:mo.accel.toFixed(1)+'×',c:'up'});
  if(m&&tradeList){const min=cur.home?50000:C.largeThreshold(m.liq);for(const t of tradeList.filter(t=>t.side&&t.usd>=min).slice(0,4))
    e.push({k:'tx'+t.tx,p:1,kind:'Large swap',title:`${short(t.wallet)} ${t.side==='buy'?'bought':'sold'} ${m.symbol}`,href:'https://solscan.io/tx/'+encodeURIComponent(t.tx),at:t.at,v:usd(t.usd),c:t.side==='buy'?'up':'down'})}
  if(m&&tradeList){const tracked=new Set(store.get('watch',[]).map(x=>x.a));for(const t of tradeList.filter(t=>t.side&&tracked.has(t.wallet)).slice(0,3))
    e.push({k:'tw'+t.tx,p:0,kind:'Tracked wallet',title:`${short(t.wallet)} ${t.side==='buy'?'bought':'sold'} ${m.symbol}`,href:'https://solscan.io/tx/'+encodeURIComponent(t.tx),at:t.at,v:usd(t.usd),c:t.side==='buy'?'up':'down'})}
  for(const x of micros)e.push({k:'mc'+x.mint,p:2,kind:'Micro-cap acceleration · high risk',title:`${x.symbol} · value ${usd(x.fdv)} · volume ${x.accel.toFixed(1)}× pace`,mint:x.mint,at:x.at,v:pct(x.chg1),c:tone(x.chg1)});
  if(trend){for(const c of [...trend.coins].filter(c=>Math.abs(c.chg24||0)>=5).sort((a,b)=>Math.abs(b.chg24)-Math.abs(a.chg24)).slice(0,4))
      e.push({k:'tr'+c.id+Math.round(c.chg24),p:2,kind:'Trending mover',title:`${c.symbol} · ${c.name}`,coin:c.id,at:c.updated,v:pct(c.chg24),c:tone(c.chg24),sp:c.spark.slice(-24)});
    for(const c of trend.categories.slice(0,3))e.push({k:'cat'+c.name,p:3,kind:'Trending narrative',title:c.name,at:trend.at,v:pct(c.chg),c:tone(c.chg)})}
  for(const n of newsList.slice(0,4))e.push({k:n.link,p:4,kind:'Solana news',title:n.title,href:n.link,at:n.at,v:'',c:''});
  return e.filter(x=>!x.at||x.at<=now+6e4).sort((a,b)=>a.p-b.p||b.at-a.at).slice(0,12)}
const items=new Map();
function renderStream(){
  const list=events(),keep=new Set(list.map(x=>x.k));
  for(const [k,el] of items)if(!keep.has(k)){el.remove();items.delete(k)}
  stream.querySelector('.do-empty')?.remove();
  list.forEach((x,i)=>{let el=items.get(x.k);
    if(!el){el=h('li',{class:'ev '+(x.c||'gold')+(seen.has(x.k)?'':' new')},h('i',{class:'dot'}),
        h('div',{},h('small',{},x.kind+' · '+ago(x.at)),x.href?ext(x.href,x.title):x.coin||x.mint?h('button',{type:'button',class:'do-link',onclick:()=>{x.coin?selectCoin(x.coin):select({type:'sol',mint:x.mint});form.scrollIntoView({behavior:'smooth'})}},x.title):h('span',{},x.title)),
        x.sp?spark(x.sp,{w:60,ht:22}):null,h('b',{class:x.c},x.v));items.set(x.k,el);seen.add(x.k)}
    else el.querySelector('small').textContent=x.kind+' · '+ago(x.at);
    if(stream.children[i]!==el)stream.insertBefore(el,stream.children[i]||null)});
  if(!list.length)stream.append(h('li',{class:'do-empty'},'Waiting for verified events…'))
}

/* ---- trending strip ---- */
/* The strip holds ten cards and swaps one every few seconds for the next coin in the live lists.
   Every card says which list it came from; "New" marks only coins that have just entered a list. */
const cards=new Map(),SLOTS=10,SRC={cg:'Searched on CoinGecko',pump:'Pump.fun pool',sol:'Trending on Solana',new:'New pool'};
let hotList=[],slots=[],cursor=0,turn=0,holdUntil=0;
const known=new Set(),fresh_=new Set();
/* position in the source's own list, and how it changed since that source was last read */
const places=new Map(),moves=new Map();
function track(list){for(const [id,rank] of list){const old=places.get(id);if(old!==undefined&&old!==rank)moves.set(id,{d:old-rank,at:Date.now()});places.set(id,rank)}}
function deck(){const by={pump:[],sol:[],new:[]};for(const x of hotList)by[x.src].push(x);
  const lists=[(trend?trend.coins:[]).map((c,i)=>({...c,src:'cg',rank:i+1})),by.pump,by.sol,by.new],out=[];
  for(let i=0;lists.some(l=>i<l.length);i++)for(const l of lists)if(l[i])out.push(l[i]);return out}
function cardFor(c){let k=cards.get(c.id);if(k)return k;
  const tag=h('small',{class:'tag t-'+c.src}),p=h('b',{class:'px'}),ch=h('span'),vol=h('small'),age=h('small'),line=h('div',{class:'line'});
  const el=h('button',{type:'button',class:'do-coin',role:'listitem',onclick:()=>pick(k.c)},
    h('span',{class:'who'},c.image?h('img',{src:c.image,alt:'',width:26,height:26,loading:'lazy',referrerpolicy:'no-referrer'}):null,h('span',{},h('b',{},c.symbol),h('small',{},c.name))),tag,p,ch,line,vol,age);
  k={el,c,tag,p,ch,vol,age,line,raw:null,sp:'',sym:el.querySelector('.who b'),nm:el.querySelector('.who small')};cards.set(c.id,k);return k}
function pick(c){
  if(c.pool&&c.mint){const coin={kind:'sol',mint:c.mint,name:c.name,symbol:c.symbol,image:c.image,pool:c.pool,dex:c.dex,price:c.price,chg24:c.chg24,vol24:c.vol24,liq:c.liq,created:c.born,at:c.updated,stale:false,
      mcap:null,fdv:null,chg1:null,volH1:null,buys:null,sells:null,buyers:null,sellers:null,traders:null,buyers15:null,buyers1h:null,pools:1,onCurve:/pump.?fun$/.test(c.dex||''),holders:null};
    select({type:'sol',mint:c.mint,pool:c.pool,row:coin})}
  else if(c.mint)select({type:'sol',mint:c.mint});else selectCoin(c.id);
  root.querySelector('.do-chartrow').scrollIntoView({behavior:still?'auto':'smooth',block:'center'})}
function update(k,c){
  k.c=c;const isNew=fresh_.has(c.id);k.sym.textContent=c.symbol;k.nm.textContent=c.name;const mv=moves.get(c.id),recent=mv&&Date.now()-mv.at<120000;
  fill(k.tag,(isNew?'New · ':'')+(c.rank?'#'+c.rank+' ':'')+SRC[c.src],recent?h('span',{class:'move '+(mv.d>0?'up':'down')},(mv.d>0?'▲':'▼')+Math.abs(mv.d)):null);k.el.classList.toggle('isnew',isNew);
  if(recent&&k.moved!==mv.at){k.moved=mv.at;k.el.classList.remove('moved-up','moved-down');void k.el.offsetWidth;k.el.classList.add(mv.d>0?'moved-up':'moved-down')}
  if(has(c.price)&&has(k.raw)&&k.raw>0&&Math.abs(c.price/k.raw-1)>=.02){k.el.classList.remove('zap');void k.el.offsetWidth;k.el.classList.add('zap')}
  k.ch.className='chg '+tone(c.chg24);k.ch.textContent=arrow(c.chg24)+' '+pct(c.chg24)+' 24h';
  k.el.classList.toggle('pos',c.chg24>0);k.el.classList.toggle('neg',c.chg24<0);k.el.setAttribute('aria-pressed',String(cur.id===c.id||cur.mint===c.mint&&!!c.mint));
  k.vol.textContent='Vol '+usd(c.vol24);k.vol.hidden=!has(c.vol24);k.age.textContent=c.born?'Pool '+ago(c.born):ago(c.updated);
  if(!has(c.price))k.p.textContent='—';else if(k.raw===null)k.p.textContent=price(c.price);else if(c.price!==k.raw){tween(k.p,k.raw,c.price,price);energy(k.el,c.price>k.raw)}k.raw=c.price;
  const l=c.spark||[],sig=l.length+':'+l[l.length-1];if(l.length>1&&sig!==k.sp){k.sp=sig;fill(k.line,spark(l,{color:l[l.length-1]>=l[0]?'#14f195':'#ff3d5a'}))}}
function renderTrend(){
  const d=deck();
  if(!d.length){if(!cards.size)fill(strip,Array.from({length:4},()=>h('div',{class:'do-coin skel'})));return}
  strip.querySelectorAll('.skel').forEach(e=>e.remove());
  const by=new Map(d.map(c=>[c.id,c]));
  slots=slots.filter(id=>by.has(id));for(const c of d){if(slots.length>=SLOTS)break;if(!slots.includes(c.id))slots.push(c.id)}
  for(const [id,k] of cards)if(!slots.includes(id)){k.el.remove();cards.delete(id)}
  const was=new Map([...cards].map(([id,k])=>[id,k.el.offsetLeft]));
  slots.forEach((id,i)=>{const c=by.get(id),k=cardFor(c);update(k,c);if(strip.children[i]!==k.el)strip.insertBefore(k.el,strip.children[i]||null)});
  if(!still)for(const [id,k] of cards){const dx=was.has(id)?was.get(id)-k.el.offsetLeft:0;if(dx)k.el.animate([{transform:`translateX(${dx}px)`},{transform:'none'}],{duration:600,easing:'cubic-bezier(.2,.8,.2,1)'})}
  trendMeta.textContent=`Rotating through ${d.length} real coins: CoinGecko searches, plus trending and new Solana pools including Pump.fun (GeckoTerminal). Not vetted.`}
/* swap one visible card for the next coin that is not on screen */
function rotate(){
  if(!live()||still||Date.now()<holdUntil)return;
  const d=deck(),shown=new Set(slots),waiting=d.filter(c=>!shown.has(c.id));if(!waiting.length||!slots.length)return;
  const next=waiting.find(c=>fresh_.has(c.id))||waiting[cursor++%waiting.length];
  const left=strip.scrollLeft,right=left+strip.clientWidth,base=strip.offsetLeft;
  const seen=slots.map((id,i)=>({id,i,el:cards.get(id).el})).filter(x=>x.el.offsetLeft-base<right-40&&x.el.offsetLeft-base+x.el.offsetWidth>left+40&&x.el.getAttribute('aria-pressed')!=='true');
  if(!seen.length)return;
  const out=seen[turn++*3%seen.length],k=cardFor(next);update(k,next);
  slots[out.i]=next.id;cards.delete(out.id);
  out.el.animate([{transform:'none',opacity:1},{transform:'translateY(-105%) scale(.9)',opacity:0}],{duration:320,easing:'ease-in',fill:'forwards'}).finished.then(()=>{
    if(!out.el.isConnected)return;k.el.classList.add('pop');setTimeout(()=>k.el.classList.remove('pop'),900);out.el.replaceWith(k.el)})}
/* hold still while someone is touching, scrolling or hovering, so a tap lands on the coin they chose */
for(const ev of ['pointerdown','pointermove','scroll','focusin'])strip.addEventListener(ev,()=>{holdUntil=Date.now()+7000},{passive:true});
async function loadHot(){try{const l=await C.hot();const first=!known.size;fresh_.clear();for(const x of l){if(!first&&!known.has(x.id))fresh_.add(x.id);known.add(x.id)}hotList=l;track(l.filter(x=>x.rank).map(x=>[x.id,x.rank]));if(first){slots=[];for(const k of cards.values())k.el.remove();cards.clear()}renderTrend()}catch(e){}}

/* ---- shield ---- */
let shieldSig='';
function renderShield(){
  if(cur.type==='coin'){shieldSig='';fill(shieldBox,h('p',{class:'do-empty'},cur.home?'DUST Shield checks Solana token contracts. SOL is the network’s own coin, so there is no token contract to score.':`DUST Shield reads Solana token contracts. ${m?m.name:'This coin'} is not a Solana token, so no score is shown.`),
    h('button',{type:'button',class:'do-go small',onclick:()=>select(OFFICIAL)},'Check $DUST'));return}
  if(!sec){fill(shieldBox,h('p',{class:'do-empty'},'Reading the contract…'));shieldSig='';return}
  const sh=C.shield(sec,m),sig=JSON.stringify(sh.checks.map(c=>[c.points,c.value]))+sh.score+[sec.creatorPct,sec.insiders,sec.lpLocked,sec.rugged];
  if(sig===shieldSig){const t=shieldBox.querySelector('.when');if(t)t.textContent='Checked '+clock(sh.at);return}shieldSig=sig;
  const t=sh.score===null?'':sh.score>=80?'ok':sh.score>=60?'warn':'bad';
  const part=(name,p,note)=>h('div',{class:'do-part'},h('div',{},h('span',{},name),h('b',{},p.of?`${p.points} / ${p.of}`:'Unknown')),meter(p.of?p.points/p.of*100:null,p.of&&p.points===p.of?'ok':p.of&&p.points/p.of>=.5?'gold':'bad'),h('small',{},note));
  const check=c=>{const r=c.points===null?null:c.points/c.weight*100;
    return h('details',{},h('summary',{},h('i',{class:'ev-dot '+(c.points===null?'unk':c.points===c.weight?'ok':c.points?'warn':'bad')}),h('span',{},c.label),h('span',{class:c.severe?'down':''},c.value),meter(r,r===100?'ok':r>0?'gold':'bad')),
      h('p',{},(c.points===null?'Unknown, so left out of the score. ':`${c.points} of ${c.weight} points. `)+c.rule))};
  fill(shieldBox,
    h('div',{class:'do-score'},ring(sh.score,'of 100',t+' big'),h('p',{class:t},sh.label),h('small',{},`Evidence coverage ${sh.coverage}%`),meter(sh.coverage,'gold'),h('small',{class:'when'},'Checked '+clock(sh.at))),
    h('div',{class:'do-checks'},
      h('p',{class:'do-verdict '+(sh.severe?'down':sec.chain?'up':'')},sh.severe?'Confirmed contract risk: the creator or an authority can still restrict or dilute holders.':sec.chain?'Contract checks: no mint, freeze or transfer restriction found.':'Contract could not be read.'),
      part('Contract security',sh.contract,'Powers still held over the token.'),part('Market maturity and ownership',sh.market,'Concentration, liquidity, holders, history. Low here means young or thin, not proof of a malicious contract.'),
      h('h4',{},'Contract'),sh.checks.filter(c=>c.group==='contract').map(check),h('h4',{},'Maturity and ownership'),sh.checks.filter(c=>c.group==='market').map(check),
      h('h4',{},'Also observed (not scored)'),[['Creator still holds',sec.creatorPct===null?'Unknown':sec.creatorPct.toFixed(1)+'% of supply'],['Linked insider wallets flagged',sec.insiders===null?'Unknown':String(sec.insiders)],
        ['Liquidity pool locked',sec.lpLocked===null?'Unknown':sec.lpLocked.toFixed(0)+'%'],['RugCheck marks it rugged',sec.rugged===null?'Unknown':sec.rugged?'Yes':'No']].map(([k,v])=>h('div',{class:'do-row'},h('span',{},k),h('b',{class:v==='Yes'?'down':''},v))),
      sh.flags.length?h('p',{class:'do-note down'},'RugCheck flags: '+sh.flags.map(f=>f.name).join(', ')):h('p',{class:'do-note'},sec.rug?'RugCheck lists no flags. That is not an audit.':'RugCheck was not reachable.')))
}

/* ---- live chain events ---- */
const LV=window.DustLive;let last=null,watching=null,drawT=0,radarT=0,seenTicks=0;
const solPrice=()=>(cur.home&&m&&m.price)||(C.peekCoinRow('solana')||{}).price||(LV.info().solUsd);
/* the SOL pool is always followed: it is the home chart and prices every SOL-quoted pool */
async function followSol(){if(!solpool||LV.has(solpool.pool))return;const p=solPrice();if(p)await LV.watch(solpool.pool,C.SOL,p,{sol:true})}
async function follow(){
  await followSol();
  const home=solpool&&solpool.pool,pool=cur.home?home:target().pool,mint=cur.home?C.SOL:cur.mint;
  if(watching&&watching!==pool){LV.unwatch(watching);watching=null;flowLine.textContent=''}
  if(!pool||pool===home){feedNote();return}
  if(m&&m.pool===pool&&m.price&&!LV.has(pool)){const ok=await LV.watch(pool,mint,m.price);if(ok)watching=pool;if((target().pool)!==pool){LV.unwatch(pool);watching=null}}
  feedNote()}
function feedNote(){
  const i=LV.info(),pool=cur.home?solpool&&solpool.pool:target().pool,on=pool&&LV.has(pool),age=i.lastEvent?Math.max(0,Math.round((Date.now()-i.lastEvent)/1000)):null;
  feedLine.dataset.s=on&&i.state==='live'?'live':i.state==='connecting'?'connecting':'poll';
  feedLine.lastChild.textContent=(on&&i.state==='live'?`Live from the Solana chain · ${int(i.events)} readings · last ${age===null?'—':age+'s'} ago${i.solUsd?' · SOL $'+i.solUsd.toFixed(2):''}`
    :i.state==='connecting'?'Connecting to the Solana live feed…':`No live stream for this pool type · checking every 15–30 s${i.solUsd?' · SOL live $'+i.solUsd.toFixed(2):''}`)}
/* apply a chain price to everything that is computed from price */
function withPrice(x,p){
  if(!x||!x.price)return x;const r=p/x.price,o={...x,price:p,live:true,stale:false,at:Date.now()};
  if(has(x.chg24)&&x.chg24>-100)o.chg24=(p/(x.price/(1+x.chg24/100))-1)*100;
  if(has(x.chg1)&&x.chg1>-100)o.chg1=(p/(x.price/(1+x.chg1/100))-1)*100;
  for(const k of ['mcap','fdv'])if(has(x[k]))o[k]=x[k]*r;
  if(has(x.high))o.high=Math.max(x.high,p);if(has(x.low))o.low=Math.min(x.low,p);return o}
function liveCandle(p,at){
  const t=target();if(!candlesNow||!candlesNow.length||!t.pool)return;
  const span=C.TF[tf]*1000,b=Math.floor(at/span)*span,c=candlesNow[candlesNow.length-1];if(b<c.t||Math.abs(p/c.c-1)>.5)return;
  candlesNow=b===c.t?[...candlesNow.slice(0,-1),{...c,h:Math.max(c.h,p),l:Math.min(c.l,p),c:p}]:[...candlesNow,{t:b,o:p,h:p,l:p,c:p,v:c.v===null?null:0}];
  chart.set(candlesNow,tf,(cur.mint||cur.id))}
function paintLive(){
  drawT=0;if(!last||!m||!live())return;const pool=cur.home?solpool&&solpool.pool:target().pool;if(last.pool!==pool)return;
  if(Math.abs(last.price/m.price-1)>1e-9){m=withPrice(m,last.price);renderMarket();liveCandle(last.price,last.at);if(Date.now()-radarT>3000){radarT=Date.now();renderRadar()}}}
LV.on((type,x)=>{
  if(type==='status'){feedNote();return}
  const pool=cur.home?solpool&&solpool.pool:target().pool;if(x.pool!==pool)return;
  seenTicks++;last=x;if(has(x.prev)&&x.price!==x.prev){globe.pulse(x.price>x.prev);status.className='do-status';status.textContent='Live chain price · '+clock(x.at)}
  if(x.cp&&(x.flow.buys||x.flow.sells)){const f=x.flow,net=f.buy-f.sell;
    fill(flowLine,'Seen live since you opened it: ',h('b',{class:'up'},`${f.buys} buy${f.buys===1?'':'s'} ${usd(f.buy)}`),' · ',h('b',{class:'down'},`${f.sells} sell${f.sells===1?'':'s'} ${usd(f.sell)}`),' · net ',h('b',{class:net>=0?'up':'down'},(net>=0?'+':'−')+usd(Math.abs(net))),
      x.trade&&x.trade.usd>=1000?h('em',{},` · large ${x.trade.side} ${usd(x.trade.usd)}`):null)}
  feedNote();if(!drawT)drawT=setTimeout(paintLive,600)});
/* trending pool cards: one combined request for all visible prices */
async function cardPrices(){
  const show=hotList.filter(x=>x.pool&&slots.includes(x.id));if(!show.length)return;
  try{const got=await C.multi(show.map(x=>x.pool));for(const x of show){const n=got.get(x.pool);if(n&&n.price>0){x.spark=x.spark&&x.spark.length?[...x.spark.slice(0,-1),n.price]:x.spark;Object.assign(x,n)}}renderTrend()}catch(e){}}

/* ---- loading a selection ---- */
/* device-only history; the first reading is kept so change can be measured */
function note(k,value,extra){const l=store.get(k,[]),last=l[l.length-1],now=Date.now();
  if(!last||last.h!==value||now-last.t>36e5){l.push({t:now,h:value,...extra});store.set(k,l.length>30?[l[0],...l.slice(-29)]:l)}}
function noteHolders(){if(sec&&has(sec.holders)&&cur.type==='sol')note('holders.'+cur.mint,sec.holders,{t10:sec.top10})}
async function loadMarket(n){
  try{let x;
    if(cur.type==='coin'){const r=await C.coinRow(cur.id);x=r&&{...r,kind:'coin'}}else x=await C.market(cur.mint);
    if(!cur_(n))return false;if(!x){if(!m)fill(head,h('b',{},'No market found'),h('span',{},cur.mint?short(cur.mint):cur.id),backButton());return false}
    const newPool=!m||m.pool!==x.pool;const tp=cur.home?solpool&&solpool.pool:target().pool;
    m=last&&last.pool===tp&&Date.now()-last.at<60000?withPrice(x,last.price):x;if(x.kind==='sol'&&has(x.liq)&&!x.stale)note('liq.'+x.mint,x.liq);renderMarket();renderRadar();renderShield();follow();return newPool}
  catch(e){if(!cur_(n))return false;if(m){m.stale=true;renderHead()}else fill(head,h('b',{},'Market source busy'),h('span',{},'Retrying automatically'),backButton());return false}
}
async function loadTrades(n){const pool=cur.home?solpool&&solpool.pool:cur.type==='sol'&&m&&m.pool;if(!pool)return;try{const r=await C.trades(pool,cur.home?C.SOL:cur.mint);if(!cur_(n))return;tradeList=r.list;renderRadar()}catch(e){}}
async function loadSecurity(n){if(cur.type!=='sol')return;try{const x=await C.security(cur.mint);if(!cur_(n))return;sec=x}catch(e){return}noteHolders();renderShield();renderVisuals()}
async function select(next){
  cur=next;const n=++seq;last=null;flowLine.textContent='';clearTimeout(retryT);retry=0;m=null;sec=null;candlesNow=null;tradeList=null;shieldSig='';factSig='';printSig='';fill(walletsBox);
  input.value='';results.hidden=true;tiles.clear();fill(metrics);
  root.querySelector('.do-shell').classList.remove('swap');void root.offsetWidth;root.querySelector('.do-shell').classList.add('swap');
  if(cur.type==='coin'){const r=trend&&trend.coins.find(c=>c.id===cur.id);if(r)m={...r,kind:'coin',at:trend.at,stale:trend.stale}}
  else m=C.peekMarket(cur.mint)||cur.row||null;
  if(cur.home&&!m){const r=C.peekCoinRow(cur.id);if(r)m={...r,kind:'coin'}}
  renderHead();renderMarket();renderRadar();renderShield();paintTf();resetChart();
  for(const [id,c] of cards)c.el.setAttribute('aria-pressed',String(cur.id===id));
  const hadPool=!!target().pool||!!target().coin;
  if(hadPool)loadChart(n);
  if(cur.home)loadSolPool(n);
  loadSecurity(n);await loadMarket(n);if(!cur_(n))return;
  if(cur.type==='sol'&&cur.id&&!target().pool)return select({type:'coin',id:cur.id,cats:cur.cats});
  if(!hadPool){paintTf();loadChart(n)}
  loadTrades(n)
}
/* switch Solana's chart to pool candles (1m to 1D, with volume) as soon as the pool is known */
async function loadSolPool(n){try{const p=await C.solPool();if(!p||!cur_(n))return;const changed=!solpool||solpool.pool!==p.pool;solpool=p;store.set('solpool',p);
    if(changed){paintTf();resetChart();loadChart(n)}loadTrades(n)}catch(e){setTimeout(()=>cur_(n)&&loadSolPool(n),15000)}}
async function selectCoin(id){
  if(id==='solana')return select(HOME);
  const n=++seq;const r=trend&&trend.coins.find(c=>c.id===id);
  fill(head,h('b',{},r?r.name:id),h('span',{},'Loading…'));
  let info_=null;try{info_=await C.coin(id)}catch(e){}
  if(!cur_(n))return;
  const cats=info_?info_.categories.slice(0,3):[];
  select(info_&&info_.mint?{type:'sol',mint:info_.mint,id,cats}:{type:'coin',id,cats})
}
async function loadTrend(){try{const t=await C.trending(q=>{if(!trend&&q.coins.length){trend=q;renderTrend()}});if(t&&t.coins.length){track(t.coins.map((c,i)=>[c.id,i+1]));trend=t;renderTrend();renderStream()}}
  catch(e){if(trend){trend.stale=true;renderTrend()}else{trendMeta.textContent='Trending source busy · retrying';setTimeout(()=>live()&&loadTrend(),30000)}}}
async function loadMicro(){try{const r=await C.micro();micros=r.list.map(x=>({...x,at:r.at}));renderStream()}catch(e){}}
async function loadNews(){try{newsList=await C.news();renderStream()}catch(e){}}

/* ---- wallet ---- */
function renderWatch(){const list=store.get('watch',[]);
  fill(watchBox,list.length?[h('h4',{},'Watched wallets (saved on this device)'),list.map(w=>h('div',{class:'do-row'},h('button',{type:'button',class:'do-link',onclick:()=>{wInput.value=w.a;scan()}},short(w.a)),
      h('b',{},!has(w.sol)?'Scan to read balance':w.sol.toFixed(4)+' SOL'+(has(w.first)&&w.sol!==w.first?` (${w.sol>w.first?'+':''}${(w.sol-w.first).toFixed(4)} since added)`:'')),
      h('button',{type:'button',class:'do-x','aria-label':'Stop watching '+short(w.a),onclick:()=>{store.set('watch',store.get('watch',[]).filter(x=>x.a!==w.a));renderWatch()}},'×')))]:null)}
async function scan(){
  const a=wInput.value.trim();
  if(!C.isAddress(a)){fill(wOut,h('p',{class:'do-empty down'},'Enter a valid public Solana address. Never enter a private key or seed phrase.'));if(a.length>50||a.split(/\s+/).length>8)wInput.value='';return}
  vault.set(false);fill(wOut,h('div',{class:'do-loading inline'},h('i'),h('p',{},'Reading public data…')));
  try{const w=await C.wallet(a,rInput.value.trim()),H=w.holdings,row=(k,v,c)=>h('div',{class:'do-row'},h('span',{},k),h('b',{class:c},v));
    const big=(k,v,f,sub)=>{const b=h('b');if(has(v))tween(b,0,v,f);else b.textContent='—';return h('div',{class:'do-metric'},h('span',{},k),b,h('small',{},sub||''))};
    const list=(t,l)=>l.length?h('details',{},h('summary',{},h('span',{},t),h('span',{},String(l.length))),h('p',{},l.slice(0,30).map(x=>`${x.symbol} ${x.value===null?'(no price)':usd(x.value)}`).join(' · '))):row(t,'0');
    const colors=['#f2cf72','#14f195','#38c6ff','#b98cff','#ff9d5c','#ff3d5a'];
    const watch=store.get('watch',[]),known=watch.find(x=>x.a===a);if(known){known.sol=w.sol;if(!has(known.first))known.first=w.sol;store.set('watch',watch)}
    fill(wOut,h('div',{class:'do-metrics'},
        big('SOL balance',w.sol,v=>v.toFixed(4),'Solana RPC'),
        big(H?'Estimated value':'SOL value',H?H.total:w.solValue,usd,H?`${H.priced} of ${H.tokens.length} tokens priced`:'CoinGecko price'),
        H?big('Recoverable rent (est.)',H.rent,v=>v.toFixed(4)+' SOL',has(w.solPrice)?'≈ '+usd(H.rent*w.solPrice):''):null,
        H&&H.slices.length?big('Largest position',H.slices[0].pct,v=>v.toFixed(0)+'%',H.slices[0].symbol):null),
      H&&H.slices.length?h('div',{class:'do-dist'},h('div',{class:'bar',role:'img','aria-label':'Portfolio distribution: '+H.slices.map(x=>x.symbol+' '+x.pct.toFixed(0)+'%').join(', ')},H.slices.map((x,i)=>{const e=h('i');e.style.width=x.pct+'%';e.style.background=colors[i];return e})),
        h('p',{},H.slices.map((x,i)=>{const d=h('em');d.style.background=colors[i];return h('span',{},d,x.symbol+' '+x.pct.toFixed(0)+'%')}))):null,
      H?[row('Token holdings',String(H.tokens.length)),row('Empty token accounts',String(H.zero)),row('Likely closable by owner',String(H.closable),H.closable?'up':''),
          H.blocked?row('Not closable (frozen, fees or other authority)',String(H.blocked)):null,H.review?row('Need review',String(H.review)):null,
          list('Forgotten balances under $1',H.small),list('Unpriced (may be unsolicited, do not interact)',H.unpriced),
          h('p',{class:'do-note'},'Low-value tokens are not recoverable SOL: selling them needs a market and fees.')]
        :h('p',{class:'do-note'},'Token holdings and recoverable rent need your own RPC URL (see above).'),
      known?null:h('button',{type:'button',class:'do-go small',onclick:e=>{const l=store.get('watch',[]).filter(x=>x.a!==a);l.push({a,sol:w.sol,first:w.sol});store.set('watch',l.slice(-5));e.target.remove();renderWatch()}},'Watch this wallet'),
      h('p',{class:'do-note'},'Estimates only. Nothing was signed or changed.'));
    renderWatch();vault.set(true);vaultNote.textContent=H?`Vault open: about ${H.rent.toFixed(4)} SOL of rent looks recoverable from ${H.closable} empty account${H.closable===1?'':'s'}. Estimate only; nothing was moved.`:`Vault open: ${w.sol.toFixed(4)} SOL read from the public chain. Add your own RPC above to see recoverable rent.`
  }catch(e){fill(wOut,h('p',{class:'do-empty down'},/https/.test(e.message)?e.message:'Could not read this wallet right now. Check the address or your RPC URL and try again.'))}
}

form.addEventListener('submit',async e=>{e.preventDefault();const q=input.value.trim();if(!q)return;
  if(C.isAddress(q)){select({type:'sol',mint:q});return}
  results.hidden=false;fill(results,h('p',{class:'do-empty'},'Searching…'));
  try{const l=await C.search(q);fill(results,l.length?l.map(t=>h('button',{type:'button',onclick:()=>select({type:'sol',mint:t.address})},h('span',{},h('b',{},t.symbol),' '+t.name,t.address===C.OFFICIAL?h('em',{class:'ok'},' Official $DUST'):null),h('small',{},short(t.address)+' · FDV '+usd(t.fdv)+' · liquidity '+(t.liq?usd(t.liq):'not reported')))):h('p',{class:'do-empty'},'No Solana token found. Try the contract address.'),
      l.length?h('p',{class:'do-note'},'Names and symbols can be copied. Check the contract.'):null)}
  catch(err){fill(results,h('p',{class:'do-empty'},'Search is busy right now. Paste a contract address instead.'))}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')results.hidden=true});
document.addEventListener('click',e=>{if(!form.contains(e.target))results.hidden=true});
/* soft light that follows the pointer across the glass */
if(!still)root.addEventListener('pointermove',e=>{const el=e.target.closest&&e.target.closest('.do-metric,.do-coin');if(!el)return;const r=el.getBoundingClientRect();el.style.setProperty('--mx',(e.clientX-r.left)+'px');el.style.setProperty('--my',(e.clientY-r.top)+'px')},{passive:true});

/* ---- start when near the screen; pause when hidden or off screen ---- */
function start(){
  if(started)return;started=true;
  C.ready.then(()=>{LV.start();setInterval(()=>live()&&follow(),7000);setInterval(()=>live()&&feedNote(),1000);setInterval(()=>live()&&cardPrices(),30000);trend=C.peekTrending();renderTrend();select(HOME);renderWatch();loadTrend();loadHot();loadNews();loadMicro();setInterval(rotate,4000);setInterval(()=>live()&&loadHot(),90000);setInterval(()=>live()&&loadMicro(),310000);
    setInterval(()=>live()&&loadMarket(seq),30000);setInterval(()=>live()&&loadChart(seq),15000);setInterval(()=>live()&&loadTrades(seq),120000);
    setInterval(()=>live()&&loadSecurity(seq),200000);setInterval(()=>live()&&loadTrend(),130000);setInterval(()=>live()&&loadNews(),600000)})}
/* begin loading with the page, so data is ready before the visitor scrolls here */
start();
new IntersectionObserver(es=>{visible=es[0].isIntersecting;root.classList.toggle('idle',!visible);if(visible){start();paintLive()}},{rootMargin:'500px'}).observe(root);
})();
