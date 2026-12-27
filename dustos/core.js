/* DUST OS data + analytics layer. Public, keyless, read-only sources. No DOM layout here. */
(()=>{
const OFFICIAL='DprTrFkug9DH4LWqKTjmcJTHrZM3GhDm2jERrARRpump';
const OFFICIAL_POOL='4Vv18wJP2vwQbgxwAZ9txEURZfPFgrEPXt5HBCfxu4Mu';
/* providers: swap a base URL or a parser here without touching the interface */
const GT='https://api.geckoterminal.com/api/v2',CG='https://api.coingecko.com/api/v3',
 RUG='https://api.rugcheck.xyz/v1',RPC='https://solana-rpc.publicnode.com',NEWS='https://solana.com/news/rss.xml';
const SOL='So11111111111111111111111111111111111111112',USDC='EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const TOKEN_PROGRAM='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',T22='TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',CURVE_TOKENS=793100000;
const isAddress=s=>/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
const num=v=>v===null||v===undefined||v===''||!isFinite(+v)?null:+v;

/* ---- persistent cache: encrypted, never older than 24 h (CoinGecko caching terms) ---- */
const DAY=864e5,cache=new Map();
let db=null,key=null;
const idb=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const ready=(async()=>{try{
  if(!globalThis.indexedDB||!globalThis.crypto||!crypto.subtle)return;
  const open=indexedDB.open('dustos',1);open.onupgradeneeded=()=>{open.result.createObjectStore('k');open.result.createObjectStore('r')};
  db=await idb(open);
  key=await idb(db.transaction('k').objectStore('k').get('aes'));
  if(!key){key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);await idb(db.transaction('k','readwrite').objectStore('k').put(key,'aes'))}
  const st=()=>db.transaction('r','readwrite').objectStore('r');
  const [ids,rows]=await Promise.all([idb(st().getAllKeys()),idb(st().getAll())]);
  await Promise.all(rows.map(async(row,i)=>{
    if(Date.now()-row.at>DAY){st().delete(ids[i]);return}
    try{const p=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv},key,row.body);cache.set(ids[i],{data:JSON.parse(new TextDecoder().decode(p)),at:row.at,stale:false})}
    catch(e){st().delete(ids[i])}}));
}catch(e){db=null}})();
async function persist(k,entry){if(!db||!key)return;try{
  const iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(entry.data)));
  db.transaction('r','readwrite').objectStore('r').put({at:entry.at,iv,body},k)}catch(e){}}

/* ---- scheduler: per host, short bursts then the free limit, priority order, dedupe, backoff, stale fallback ---- */
const RATE={'api.geckoterminal.com':[3000,5],'api.coingecko.com':[4000,4],'api.rugcheck.xyz':[700,2],'solana-rpc.publicnode.com':[350,3],'solana.com':[1000,1]};
const BACKGROUND=7;/* prefetches only run while there is spare allowance for taps */
const lanes={},inflight=new Map(),queued=new Map();
function enqueue(host,prio,job,k){const [,burst]=RATE[host]||[500,2],l=lanes[host]||(lanes[host]={q:[],tokens:burst,t:Date.now(),hold:0,fails:0,timer:0});
  return new Promise((ok,no)=>{const item={prio,job,ok,no,host,k};l.q.push(item);queued.set(k,item);pump(host)})}
function bump(k,prio){const item=queued.get(k);if(item&&prio<item.prio){item.prio=prio;pump(item.host)}}
function pump(host){const l=lanes[host],[gap,burst]=RATE[host]||[500,2],now=Date.now();clearTimeout(l.timer);
  l.tokens=Math.min(burst,l.tokens+(now-l.t)/gap);l.t=now;l.q.sort((a,b)=>a.prio-b.prio);
  while(l.q.length&&now>=l.hold){const need=l.q[0].prio>=BACKGROUND?Math.min(3,burst):1;
    if(l.tokens<need)break;
    const item=l.q.shift();queued.delete(item.k);l.tokens--;
    item.job().then(v=>{l.fails=0;item.ok(v)},e=>{if(!/HTTP 4(00|04)/.test(e.message)&&Date.now()>=l.hold){l.fails++;/* one step per outage, however many requests of a burst fail */l.hold=Date.now()+Math.min(60000,4000*2**(l.fails-1));l.tokens=0;pump(host)}item.no(e)})}
  if(l.q.length){const need=l.q[0].prio>=BACKGROUND?Math.min(3,burst):1;l.timer=setTimeout(()=>pump(host),Math.max(60,l.hold-now,(need-l.tokens)*gap))}}
async function request(url,{ttl=30000,prio=3,text=false,body,save=true}={}){
  await ready;
  const k=url+(body||''),hit=cache.get(k);
  if(hit&&Date.now()-hit.at<ttl)return {...hit,stale:false};
  if(inflight.has(k)){bump(k,prio);return inflight.get(k)}
  const host=new URL(url).host;
  const p=enqueue(host,prio,async()=>{
      const r=await fetch(url,{signal:AbortSignal.timeout(12000),...(body?{method:'POST',headers:{'content-type':'application/json'},body}:{})});
      if(!r.ok)throw new Error('HTTP '+r.status);
      return {data:text?await r.text():await r.json(),at:Date.now(),stale:false}},k)
    .then(out=>{cache.set(k,out);if(cache.size>90)cache.delete(cache.keys().next().value);if(save&&!body)persist(k,out);return out})
    .catch(e=>{if(hit&&Date.now()-hit.at<DAY)return {...hit,stale:true};throw e})
    .finally(()=>inflight.delete(k));
  inflight.set(k,p);return p}
/* last saved answer, for instant repaint before the network replies */
const peek=url=>{const h=cache.get(url);return h&&Date.now()-h.at<DAY?{...h,stale:true}:null};

/* ---- Solana token market (GeckoTerminal) ---- */
const poolsUrl=mint=>`${GT}/networks/solana/tokens/${mint}/pools?include=base_token,quote_token`;
const safeImg=u=>/^https:\/\/(coin-images\.coingecko\.com|assets\.coingecko\.com|assets\.geckoterminal\.com)\//.test(u||'')?u:null;
function tokenMap(inc){const m=new Map();for(const t of inc||[])m.set(t.id,t.attributes);return m}
function parseMarket(mint,r){
  if(!r)return null;const toks=tokenMap(r.data.included),id='solana_'+mint;
  const pools=(r.data.data||[]).filter(p=>p.relationships.base_token.data.id===id).sort((a,b)=>(num(b.attributes.reserve_in_usd)||0)-(num(a.attributes.reserve_in_usd)||0));
  if(!pools.length)return null;
  const p=pools[0],a=p.attributes,t=toks.get(id)||{},T=a.transactions||{},tx=T.h24||{},dex=((p.relationships.dex||{}).data||{}).id||'';
  return {kind:'sol',mint,name:t.name||a.name.split(' / ')[0],symbol:t.symbol||a.name.split(' / ')[0],image:safeImg(t.image_url),pool:a.address,dex,
    price:num(a.base_token_price_usd),mcap:num(a.market_cap_usd),fdv:num(a.fdv_usd),vol24:num(a.volume_usd&&a.volume_usd.h24),volH1:num(a.volume_usd&&a.volume_usd.h1),
    liq:num(a.reserve_in_usd),chg24:num(a.price_change_percentage&&a.price_change_percentage.h24),chg1:num(a.price_change_percentage&&a.price_change_percentage.h1),
    buys:num(tx.buys),sells:num(tx.sells),buyers:num(tx.buyers),sellers:num(tx.sellers),traders:num(tx.unique_traders),buyers15:num(T.m15&&T.m15.buyers),buyers1h:num(T.h1&&T.h1.buyers),pools:pools.length,
    created:a.pool_created_at?Date.parse(a.pool_created_at):null,onCurve:/pump.?fun$/.test(dex),holders:null,at:r.at,stale:r.stale}}
const market=async mint=>parseMarket(mint,await request(poolsUrl(mint),{ttl:25000,prio:1}));
const peekMarket=mint=>parseMarket(mint,peek(poolsUrl(mint)));
async function search(q){
  const r=await request(`${GT}/search/pools?query=${encodeURIComponent(q)}&network=solana&include=base_token`,{ttl:60000,prio:0,save:false});
  const toks=tokenMap(r.data.included),seen=new Map();
  for(const p of r.data.data||[]){const id=p.relationships.base_token.data.id,a=id.replace(/^solana_/,''),t=toks.get(id)||{},liq=num(p.attributes.reserve_in_usd)||0;
    if(!seen.has(a)||seen.get(a).liq<liq)seen.set(a,{address:a,name:t.name||'',symbol:t.symbol||p.attributes.name,liq,mcap:num(p.attributes.market_cap_usd),fdv:num(p.attributes.fdv_usd)})}
  return [...seen.values()].sort((a,b)=>(b.address===OFFICIAL)-(a.address===OFFICIAL)||b.liq-a.liq).slice(0,8)}

/* ---- the busiest SOL/USDC pool: source of Solana's short-interval candles and recent swaps ---- */
async function solPool(){const r=await request(poolsUrl(SOL),{ttl:36e5,prio:1});
  const list=(r.data.data||[]).filter(p=>p.relationships.base_token.data.id==='solana_'+SOL&&((p.relationships.quote_token||{}).data||{}).id==='solana_'+USDC)
    .sort((a,b)=>(num(b.attributes.volume_usd&&b.attributes.volume_usd.h24)||0)-(num(a.attributes.volume_usd&&a.attributes.volume_usd.h24)||0));
  if(!list.length)return null;
  return {pool:list[0].attributes.address,dex:((list[0].relationships.dex||{}).data||{}).id||'a Solana exchange'}}

/* ---- candles: GeckoTerminal for Solana pools, CoinGecko for listed coins ---- */
const TF={'1m':60,'5m':300,'15m':900,'30m':1800,'1H':3600,'4H':14400,'1D':86400};
const POOL_TF={'1m':['minute',1],'5m':['minute',5],'15m':['minute',15],'1H':['hour',1],'4H':['hour',4],'1D':['day',1]};
const COIN_TF={'30m':[1,1800],'1H':[1,1800],'4H':[30,14400],'1D':[30,14400]};
const supported=target=>Object.keys(target.coin?COIN_TF:POOL_TF);
/* merge smaller candles into bigger ones; input must be finer than or equal to `secs` */
function aggregate(list,secs){const out=[];for(const c of list){const t=Math.floor(c.t/(secs*1000))*secs*1000,l=out[out.length-1];
    if(l&&l.t===t){l.h=Math.max(l.h,c.h);l.l=Math.min(l.l,c.l);l.c=c.c;if(l.v!==null)l.v+=c.v}else out.push({t,o:c.o,h:c.h,l:c.l,c:c.c,v:c.v})}
  return out}
const clean=list=>{const m=new Map();for(const c of list)if(c.c>0&&c.h>=c.l)m.set(c.t,c);return [...m.values()].sort((a,b)=>a.t-b.t)};
function candleUrl(target,tf){
  if(target.coin){const [days]=COIN_TF[tf];return `${CG}/coins/${encodeURIComponent(target.coin)}/ohlc?vs_currency=usd&days=${days}`}
  const [u,a]=POOL_TF[tf];return `${GT}/networks/solana/pools/${target.pool}/ohlcv/${u}?aggregate=${a}&limit=300&currency=usd&token=base`}
function parseCandles(target,tf,r){
  if(!r)return null;let list;
  if(target.coin){const [,native]=COIN_TF[tf];
    /* CoinGecko stamps the END of each period */
    list=clean((r.data||[]).map(c=>({t:c[0]-native*1000,o:+c[1],h:+c[2],l:+c[3],c:+c[4],v:null})));
    if(TF[tf]>native)list=aggregate(list,TF[tf])}
  else list=clean((r.data.data.attributes.ohlcv_list||[]).map(c=>({t:c[0]*1000,o:+c[1],h:+c[2],l:+c[3],c:+c[4],v:+c[5]})));
  return {list,at:r.at,stale:r.stale}}
const candles=async(target,tf,prio=0)=>parseCandles(target,tf,await request(candleUrl(target,tf),{ttl:TF[tf]<900?14000:60000,prio}));
const peekCandles=(target,tf)=>parseCandles(target,tf,peek(candleUrl(target,tf)));
async function trades(pool,mint){const r=await request(`${GT}/networks/solana/pools/${pool}/trades`,{ttl:60000,prio:4});
  return {list:(r.data.data||[]).map(d=>d.attributes).map(a=>({at:Date.parse(a.block_timestamp),usd:+a.volume_in_usd,
    side:a.to_token_address===mint?'buy':a.from_token_address===mint?'sell':null,wallet:a.tx_from_address,tx:a.tx_hash})),at:r.at,stale:r.stale}}

/* ---- trending (CoinGecko: most searched on CoinGecko in the last 24 h) ---- */
const TRENDING=CG+'/search/trending';
const marketsUrl=ids=>`${CG}/coins/markets?vs_currency=usd&sparkline=true&price_change_percentage=1h,24h&ids=${ids.map(encodeURIComponent).join(',')}`;
const trendIds=t=>(t.data.coins||[]).slice(0,10).map(c=>c.item.id);
const row=c=>({id:c.id,name:c.name,symbol:String(c.symbol).toUpperCase(),image:safeImg(c.image),price:num(c.current_price),chg24:num(c.price_change_percentage_24h),
  chg1:num(c.price_change_percentage_1h_in_currency),vol24:num(c.total_volume),mcap:num(c.market_cap),fdv:num(c.fully_diluted_valuation),high:num(c.high_24h),low:num(c.low_24h),
  rank:num(c.market_cap_rank),spark:((c.sparkline_in_7d||{}).price||[]).filter(v=>v>0),updated:Date.parse(c.last_updated)});
function parseTrending(t,m){if(!t||!m)return null;const by=new Map((m.data||[]).map(c=>[c.id,row(c)]));
  return {coins:trendIds(t).map(id=>by.get(id)).filter(Boolean),
    categories:(t.data.categories||[]).slice(0,6).map(c=>({name:c.name,chg:num(c.data&&c.data.market_cap_change_percentage_24h&&c.data.market_cap_change_percentage_24h.usd)})),
    at:m.at,stale:m.stale||t.stale}}
/* the trending list already carries price and 24h change: paint it first, then add volume and 7-day lines */
const money=v=>typeof v==='string'?num(v.replace(/[$,]/g,'')):num(v);
function quickTrending(t){return {coins:(t.data.coins||[]).slice(0,10).filter(x=>x.item.symbol).map(({item:c})=>{const d=c.data||{};return {id:c.id,name:c.name,symbol:String(c.symbol).toUpperCase(),image:safeImg(c.small),
    price:money(d.price),chg24:num(d.price_change_percentage_24h&&d.price_change_percentage_24h.usd),chg1:null,vol24:money(d.total_volume),mcap:money(d.market_cap),fdv:null,high:null,low:null,rank:num(c.market_cap_rank),spark:[],updated:t.at}}),
  categories:(t.data.categories||[]).slice(0,6).map(c=>({name:c.name,chg:num(c.data&&c.data.market_cap_change_percentage_24h&&c.data.market_cap_change_percentage_24h.usd)})),at:t.at,stale:t.stale}}
async function trending(early){const t=await request(TRENDING,{ttl:300000,prio:0});if(early)early(quickTrending(t));
  return parseTrending(t,await request(marketsUrl(trendIds(t)),{ttl:100000,prio:1}))}
const peekTrending=()=>{const t=peek(TRENDING);return t?parseTrending(t,peek(marketsUrl(trendIds(t)))):null};
const peekCoinRow=id=>{const r=peek(marketsUrl([id])),c=r&&(r.data||[])[0];return c?{...row(c),at:r.at,stale:true}:null};
async function coinRow(id){const r=await request(marketsUrl([id]),{ttl:60000,prio:1});const c=(r.data||[])[0];return c?{...row(c),at:r.at,stale:r.stale}:null}
/* only treat a coin as a Solana token when Solana is its home chain, not a bridged copy */
async function coin(id){const r=await request(`${CG}/coins/${encodeURIComponent(id)}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false`,{ttl:DAY,prio:0});
  const d=r.data,mint=d.asset_platform_id==='solana'&&d.platforms&&d.platforms.solana;
  return {mint:mint&&isAddress(mint)?mint:null,categories:(d.categories||[]).filter(Boolean).slice(0,4)}}

/* ---- security + holders ---- */
const rpc=async(method,params,{url=RPC,ttl=60000}={})=>{const r=await request(url,{ttl,prio:2,save:false,body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  if(r.data.error){cache.delete(url+JSON.stringify({jsonrpc:'2.0',id:1,method,params}));throw new Error(r.data.error.message)}return r.data.result};
async function security(mint){
  const [chain,rug]=await Promise.allSettled([rpc('getAccountInfo',[mint,{encoding:'jsonParsed'}]),request(RUG+'/tokens/'+mint+'/report',{ttl:180000,prio:2})]);
  const acc=chain.status==='fulfilled'&&chain.value&&chain.value.value,info=acc&&acc.data&&acc.data.parsed&&acc.data.parsed.info,r=rug.status==='fulfilled'?rug.value.data:null;
  const o={mint,at:Date.now(),chain:!!info,rug:!!r,mintAuth:info?info.mintAuthority:undefined,freezeAuth:info?info.freezeAuthority:undefined,
    program:acc?(acc.owner===TOKEN_PROGRAM?'SPL Token':'Token-2022'):null,extensions:info?(info.extensions||[]):null,
    holders:null,top1:null,top10:null,curve:null,flags:[],poolPct:null,creatorPct:null,insiders:null,lpLocked:null,rugged:null};
  if(r){o.holders=num(r.totalHolders);
    const supply=num(r.token&&r.token.supply);o.creatorPct=supply&&num(r.creatorBalance)!==null?100*r.creatorBalance/supply:null;
    o.insiders=num(r.graphInsidersDetected);o.rugged=typeof r.rugged==='boolean'?r.rugged:null;
    const lp=(r.markets||[]).map(m=>num(m.lp&&m.lp.lpLockedPct)).filter(v=>v!==null);o.lpLocked=lp.length?Math.max(...lp):null;o.flags=(r.risks||[]).map(x=>({name:x.name,level:x.level}));
    const known=r.knownAccounts||{},pools=new Set((r.markets||[]).flatMap(m=>[m.pubkey,m.liquidityA,m.liquidityB]).filter(Boolean));
    const isPool=h=>pools.has(h.owner)||pools.has(h.address)||/AMM|LOCKER/.test((known[h.owner]||known[h.address]||{}).type||'');
    const top=r.topHolders||[],users=top.filter(h=>!isPool(h)),poolPct=top.filter(isPool).reduce((s,h)=>s+h.pct,0),free=100-poolPct;
    if(top.length&&free>0){o.poolPct=poolPct;o.top1=users.length?Math.min(100,users[0].pct/free*100):0;o.top10=Math.min(100,users.slice(0,10).reduce((s,h)=>s+h.pct,0)/free*100)}
    const pf=(r.markets||[]).find(m=>m.marketType==='pump_fun');
    if(pf&&pf.lp&&num(pf.lp.base)!==null)o.curve=Math.max(0,Math.min(100,(CURVE_TOKENS-pf.lp.base)/CURVE_TOKENS*100))}
  return o}

/* ---- DUST Shield: one documented method for every token (weights unchanged from v1.0) ---- */
const RISKY={permanentDelegate:e=>e.state&&e.state.delegate,transferHook:e=>e.state&&e.state.programId,nonTransferable:()=>true,
  transferFeeConfig:e=>{const f=e.state&&e.state.newerTransferFee;return f&&f.transferFeeBasisPoints>0},
  defaultAccountState:e=>e.state&&e.state.accountState==='frozen',pausableConfig:e=>e.state&&e.state.authority,mintCloseAuthority:e=>e.state&&e.state.closeAuthority};
function shield(sec,m,now=Date.now()){
  const C=[],add=(group,id,label,weight,points,value,rule,severe)=>C.push({group,id,label,weight,points,value,rule,severe:!!severe});
  const known=v=>v!==undefined&&v!==null;
  add('contract','mint','Mint authority',15,sec&&sec.chain?(sec.mintAuth?0:15):null,sec&&sec.chain?(sec.mintAuth?'Active: supply can grow':'Revoked'):'Unknown','Revoked earns all points.',sec&&sec.chain&&!!sec.mintAuth);
  add('contract','freeze','Freeze authority',15,sec&&sec.chain?(sec.freezeAuth?0:15):null,sec&&sec.chain?(sec.freezeAuth?'Active: accounts can be frozen':'Revoked'):'Unknown','Revoked earns all points.',sec&&sec.chain&&!!sec.freezeAuth);
  let bad=null;if(sec&&sec.extensions)bad=sec.extensions.filter(e=>RISKY[e.extension]&&RISKY[e.extension](e)).map(e=>e.extension);
  add('contract','ext','Token program',10,bad?(bad.length?0:10):null,bad?sec.program+(bad.length?': '+bad.join(', '):': no transfer restrictions found'):'Unknown','Permanent delegate, transfer hook or fee, pause, default-frozen or non-transferable earn zero.',bad&&bad.length);
  const t10=sec&&sec.top10;
  add('market','conc','Holder concentration',20,known(t10)?(t10<=15?20:t10<=30?14:t10<=50?7:0):null,known(t10)?`Top 10 hold ${t10.toFixed(0)}% of supply outside pools`:'Unknown','Pools, bonding curve and lockers excluded. ≤15% full, ≤30% 14, ≤50% 7, above 0.');
  const liq=m&&m.liq;
  add('market','liq','Liquidity',20,known(liq)?(liq>=250000?20:liq>=50000?14:liq>=10000?7:0):null,known(liq)?'$'+Math.round(liq).toLocaleString('en-US'):'Unknown','≥$250K full, ≥$50K 14, ≥$10K 7, below 0.');
  const h=(m&&known(m.holders))?m.holders:sec&&sec.holders;
  add('market','holders','Holder base',10,known(h)?(h>=1000?10:h>=100?5:0):null,known(h)?h.toLocaleString('en-US')+' holding accounts':'Unknown','≥1,000 full, ≥100 half, below 0.');
  const age=m&&known(m.created)?(now-m.created)/864e5:null,n=m&&known(m.buys)&&known(m.sells)?m.buys+m.sells:null;
  add('market','act','Track record',10,age!==null&&n!==null?(age>=30?5:age>=7?3:0)+(n>=500?5:n>=50?3:0):null,age!==null&&n!==null?`${age<1?Math.max(1,Math.round(age*24))+' h':Math.floor(age)+' d'} old · ${n} swaps in 24h`:'Unknown','Age ≥30d 5 (≥7d 3) plus 24h swaps ≥500 5 (≥50 3).');
  const have=C.filter(c=>c.points!==null),cover=have.reduce((s,c)=>s+c.weight,0);
  /* contract, concentration and liquidity evidence are essential: without them no score, so a gap can never raise one */
  const essential=['mint','freeze','conc','liq'].every(id=>C.some(c=>c.id===id&&c.points!==null));
  let score=cover>=70&&essential?Math.round(have.reduce((s,c)=>s+c.points,0)/cover*100):null;
  const severe=C.some(c=>c.severe);if(score!==null&&severe)score=Math.min(score,40);
  const label=score===null?'Insufficient data':score>=80?'Fewer risk flags':score>=60?'Use caution':'High risk factors';
  const part=g=>{const k=C.filter(c=>c.group===g&&c.points!==null);return {points:k.reduce((s,c)=>s+c.points,0),of:k.reduce((s,c)=>s+c.weight,0)}};
  return {checks:C,coverage:cover,score,label,severe,contract:part('contract'),market:part('market'),flags:sec?sec.flags:[],at:sec&&sec.at}}

/* ---- momentum, breakout, large swaps ---- */
function momentum(m){
  if(!m||m.vol24===null||m.vol24===undefined)return null;
  const n=(m.buys||0)+(m.sells||0),enough=m.vol24>=1000&&m.volH1!==null;
  return {enough,accel:enough?m.volH1/(m.vol24/24):null,buyShare:n?m.buys/n*100:null,traders:m.traders,perTrader:m.traders?n/m.traders:null,chg1:m.chg1}}
/* breakout: last close above the prior 20 highs, with volume at least 2x their average */
function breakout(list){
  if(!list||list.length<21)return {state:'short',have:list?list.length:0};
  const last=list[list.length-1],prior=list.slice(-21,-1),high=Math.max(...prior.map(c=>c.h));
  const avg=last.v===null?null:prior.reduce((s,c)=>s+c.v,0)/20,ratio=avg?last.v/avg:null;
  return {state:last.c>high&&(ratio===null||ratio>=2)?'yes':'no',high,ratio}}
const largeThreshold=liq=>Math.max(500,(liq||0)*.005);

/* ---- live pool feed: GeckoTerminal trending and newly created Solana pools ---- */
function poolCoins(r,isNew,from=0){const toks=tokenMap(r.data.included);return (r.data.data||[]).map((p,at)=>{const a=p.attributes,id=p.relationships.base_token.data.id,t=toks.get(id)||{},mint=id.replace(/^solana_/,''),
    dex=(((p.relationships.dex||{}).data)||{}).id||'',ch=a.price_change_percentage||{},price=num(a.base_token_price_usd),liq=num(a.reserve_in_usd),vol24=num(a.volume_usd&&a.volume_usd.h24);
  /* reference points: the price now and what it was 24h, 6h, 1h and 5m ago */
  const spark=[ch.h24,ch.h6,ch.h1,ch.m5,0].map(num).filter(v=>v!==null&&v>-100).map(v=>price/(1+v/100)).filter(v=>v>0);
  return {id:'sol:'+mint,mint,symbol:t.symbol||String(a.name).split(' / ')[0],name:t.name||String(a.name).split(' / ')[0],image:safeImg(t.image_url),price,chg24:num(ch.h24),vol24,liq,spark,pool:a.address,dex,
    rank:isNew?null:from+at+1,updated:r.at,born:a.pool_created_at?Date.parse(a.pool_created_at):null,src:/pump/.test(dex)?'pump':isNew?'new':'sol'}})
  .filter(x=>x.price>0&&x.mint!==SOL&&x.mint!==USDC&&!/^(USDC|USDT|SOL|WSOL)$/i.test(x.symbol)&&x.liq>=3000&&x.vol24>=(isNew?3000:15000))}
async function multi(pools){const r=await request(`${GT}/networks/solana/pools/multi/${pools.join(',')}`,{ttl:20000,prio:6,save:false});
  return new Map((r.data.data||[]).map(p=>{const a=p.attributes;return [a.address,{price:num(a.base_token_price_usd),chg24:num(a.price_change_percentage&&a.price_change_percentage.h24),vol24:num(a.volume_usd&&a.volume_usd.h24),updated:r.at}]}))}
async function hot(){const u=`${GT}/networks/solana/`,get=q=>request(u+q,{ttl:75000,prio:3,save:false});
  const r=await Promise.allSettled([get('trending_pools?include=base_token'),get('trending_pools?include=base_token&page=2'),get('new_pools?include=base_token')]);
  const out=new Map();r.forEach((x,i)=>{if(x.status==='fulfilled')for(const coin of poolCoins(x.value,i===2,i===1?((r[0].value&&r[0].value.data.data)||[]).length:0))if(!out.has(coin.id))out.set(coin.id,coin)});
  if(!out.size)throw new Error('feed unavailable');return [...out.values()]}

/* ---- accumulation / distribution: Chaikin money flow over the last 20 candles ---- */
function flow(list){
  const l=(list||[]).filter(c=>c.v>0).slice(-20);if(l.length<10)return {state:'short',have:l.length};
  let mf=0,v=0;for(const c of l){const r=c.h-c.l;mf+=r?((c.c-c.l)-(c.h-c.c))/r*c.v:0;v+=c.v}
  const x=v?mf/v:0;return {state:x>=.1?'Accumulation':x<=-.1?'Distribution':'Balanced',value:x,have:l.length}}
/* ---- wallet behaviour in the recent swap feed (idea reused from FOMO APEX, public data only) ---- */
function wallets(trades){
  const by=new Map();
  for(const t of trades||[]){if(!t.side||!t.wallet)continue;const w=by.get(t.wallet)||{wallet:t.wallet,buys:0,sells:0,bought:0,sold:0};by.set(t.wallet,w);
    if(t.side==='buy'){w.buys++;w.bought+=t.usd}else{w.sells++;w.sold+=t.usd}}
  const list=[...by.values()].map(w=>({...w,net:w.bought-w.sold,volume:w.bought+w.sold,
    tag:w.buys&&w.sells?'Two-way trader':w.buys>=3?'Repeat buyer':w.sells>=3?'Repeat seller':w.buys?'Buyer':'Seller'})).sort((a,b)=>b.volume-a.volume);
  const vol=list.reduce((s,w)=>s+w.volume,0),n=list.length;
  return {list,count:n,volume:vol,net:list.reduce((s,w)=>s+w.net,0),top3:vol?list.slice(0,3).reduce((s,w)=>s+w.volume,0)/vol*100:null,
    twoWay:n?list.filter(w=>w.buys&&w.sells).length/n*100:null}}
/* unique buyers in the last 15 minutes against the hourly pace */
const buyerAccel=m=>m&&m.buyers1h>=8&&m.buyers15!==null?m.buyers15/(m.buyers1h/4):null;
/* ---- keyword narrative tag from a token's own name and symbol: a label, not analysis ---- */
function narrative(name='',symbol=''){
  const t=`${name} ${symbol}`.toLowerCase();
  const table=[['AI',/\b(ai|agent|gpt|claude|grok|bot|neural)\b|anthropic|openai/],['Seasonal',/santa|xmas|christmas|grinch|snow|new ?year/],
    ['Animal',/dog|cat|inu|pepe|frog|monkey|bear|horse|penguin|shib/],['Public figure',/trump|elon|musk|biden/],['Science and tech',/quantum|nvidia|robot|robo|space|fusion|cyber/]];
  const hit=table.find(([,re])=>re.test(t));return hit?hit[0]:null}
/* ---- micro-cap acceleration across GeckoTerminal trending Solana pools ---- */
const MICRO={fdv:1e6,liq:1e4,buys:30,accel:2};
function pickMicro(data){
  const toks=tokenMap(data.included),out=[];
  for(const p of data.data||[]){const a=p.attributes,id=p.relationships.base_token.data.id,t=toks.get(id)||{},tx=(a.transactions||{}).h1||{};
    const fdv=num(a.market_cap_usd)??num(a.fdv_usd),liq=num(a.reserve_in_usd),v24=num(a.volume_usd&&a.volume_usd.h24),v1=num(a.volume_usd&&a.volume_usd.h1);
    if(fdv===null||fdv>MICRO.fdv||!(liq>=MICRO.liq)||!(tx.buys>=MICRO.buys)||!(tx.buys>tx.sells)||!v24||v1===null)continue;
    const accel=v1/(v24/24);if(accel<MICRO.accel)continue;
    out.push({mint:id.replace(/^solana_/,''),symbol:t.symbol||a.name.split(' / ')[0],fdv,accel,chg1:num(a.price_change_percentage&&a.price_change_percentage.h1)})}
  return out.sort((a,b)=>b.accel-a.accel).slice(0,3)}
async function micro(){const r=await request(`${GT}/networks/solana/trending_pools?include=base_token`,{ttl:300000,prio:6});return {list:pickMicro(r.data),at:r.at}}

/* ---- news ---- */
async function news(){const r=await request(NEWS,{ttl:600000,text:true,prio:5});
  const x=new DOMParser().parseFromString(r.data,'text/xml'),out=[];
  [...x.querySelectorAll('item')].slice(0,5).forEach(i=>{const link=((i.querySelector('link')||{}).textContent||'').trim(),at=Date.parse((i.querySelector('pubDate')||{}).textContent);
    if(/^https:\/\/solana\.com\//.test(link))out.push({title:i.querySelector('title').textContent.trim().slice(0,120),link,at})});
  return out}

/* ---- wallet: read-only, public address only ---- */
function classify(acc,owner){ /* parsed token account -> can its rent be reclaimed by this owner? */
  const i=acc&&acc.data&&acc.data.parsed&&acc.data.parsed.info;if(!i)return 'unknown';
  if(i.tokenAmount.amount!=='0')return 'holding';
  if(i.state==='frozen')return 'blocked';
  if(i.closeAuthority&&i.closeAuthority!==owner)return 'blocked';
  for(const e of i.extensions||[]){const s=e.state||{};
    if(e.extension==='transferFeeAmount'&&+s.withheldAmount>0)return 'blocked';
    if(/confidential/i.test(e.extension))return 'review';
    if(e.extension==='cpiGuard'&&s.lockCpi)return 'review'}
  return 'closable'}
/* Balance comes from the public node. Token lists need an RPC that allows it; the free
   public nodes tested do not, so the visitor may supply their own endpoint. */
async function wallet(owner,ownRpc){
  if(!isAddress(owner))throw new Error('That is not a valid Solana address.');
  const [bal,solRow]=await Promise.allSettled([rpc('getBalance',[owner],{ttl:30000}),coinRow('solana')]);
  if(bal.status==='rejected')throw bal.reason;
  const sol=bal.value.value/1e9,solPrice=solRow.status==='fulfilled'&&solRow.value?solRow.value.price:null;
  const out={owner,sol,solPrice,solValue:solPrice===null?null:sol*solPrice,holdings:null,at:Date.now()};
  if(!ownRpc)return out;
  if(!/^https:\/\//.test(ownRpc))throw new Error('The endpoint must start with https://');
  const lists=await Promise.all([TOKEN_PROGRAM,T22].map(programId=>rpc('getTokenAccountsByOwner',[owner,{programId},{encoding:'jsonParsed'}],{url:ownRpc,ttl:30000})));
  const groups={closable:[],blocked:[],review:[],unknown:[],holding:[]},by={};
  for(const {pubkey,account} of lists.flatMap(l=>l.value)){const k=classify(account,owner),i=account.data.parsed.info;
    groups[k].push({pubkey,lamports:account.lamports});
    if(k==='holding'){const h=by[i.mint]||(by[i.mint]={mint:i.mint,amount:0,frozen:false});h.amount+=+i.tokenAmount.uiAmountString;h.frozen=h.frozen||i.state==='frozen'}}
  const held=Object.values(by),meta={};
  for(let i=0;i<Math.min(held.length,90);i+=30){try{const r=await request(`${GT}/networks/solana/tokens/multi/${held.slice(i,i+30).map(h=>h.mint).join(',')}`,{ttl:60000,prio:2,save:false});
      for(const t of r.data.data||[])meta[t.attributes.address]=t.attributes}catch(e){}}
  const tokens=held.map(h=>{const t=meta[h.mint]||{},p=num(t.price_usd);return {...h,symbol:t.symbol||h.mint.slice(0,4)+'…',value:p===null?null:p*h.amount,suspicious:h.frozen||p===null}}).sort((a,b)=>(b.value||0)-(a.value||0));
  const total=(out.solValue||0)+tokens.reduce((s,t)=>s+(t.value||0),0);
  out.holdings={tokens,total:solPrice===null?null:total,priced:tokens.filter(t=>t.value!==null).length,
    small:tokens.filter(t=>t.value!==null&&t.value<1),unpriced:tokens.filter(t=>t.value===null),
    zero:groups.closable.length+groups.blocked.length+groups.review.length,closable:groups.closable.length,blocked:groups.blocked.length,review:groups.review.length+groups.unknown.length,
    rent:groups.closable.reduce((s,a)=>s+a.lamports,0)/1e9,
    slices:total>0?[{symbol:'SOL',value:out.solValue||0},...tokens.filter(t=>t.value>0)].sort((a,b)=>b.value-a.value).slice(0,6).map(t=>({symbol:t.symbol,pct:t.value/total*100})):[]};
  return out}

window.DustCore={multi,hot,OFFICIAL,OFFICIAL_POOL,SOL,solPool,peekCoinRow,TF,ready,isAddress,search,market,peekMarket,supported,aggregate,candles,peekCandles,parseCandles,trades,
  trending,peekTrending,coin,coinRow,security,shield,momentum,breakout,flow,wallets,buyerAccel,narrative,micro,pickMicro,largeThreshold,news,wallet,classify,request,peek};
})();
