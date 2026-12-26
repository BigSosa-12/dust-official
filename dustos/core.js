/* DUST OS data + analytics layer. Public, keyless, read-only sources. No DOM here. */
(()=>{
const OFFICIAL='DprTrFkug9DH4LWqKTjmcJTHrZM3GhDm2jERrARRpump';
const DEX='https://api.dexscreener.com',GT='https://api.geckoterminal.com/api/v2/networks/solana',JUP='https://api.jup.ag',
 RUG='https://api.rugcheck.xyz/v1',RPC='https://solana-rpc.publicnode.com',CG='https://api.coingecko.com/api/v3',NEWS='https://solana.com/news/rss.xml';
const TOKEN_PROGRAM='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',CURVE_TOKENS=793100000;
const isAddress=s=>/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
const num=v=>v===null||v===undefined||v===''||!isFinite(+v)?null:+v;

/* ---- scheduler: per-host spacing, dedupe, cache, backoff, stale fallback ---- */
const GAP={'api.jup.ag':2100,'api.geckoterminal.com':2300,'api.dexscreener.com':300,'api.rugcheck.xyz':600,'solana-rpc.publicnode.com':350,'api.coingecko.com':3000,'solana.com':1000};
const lane={},cache=new Map(),inflight=new Map();
function slot(host){const l=lane[host]||(lane[host]={next:0,fails:0,until:0});const now=Date.now();
  if(l.until>now)return Promise.reject(new Error('cooling down after errors'));
  const at=Math.max(now,l.next);l.next=at+(GAP[host]||500);return new Promise(r=>setTimeout(r,at-now))}
async function request(url,{ttl=30000,text=false,body}={}){
  const key=url+(body||''),hit=cache.get(key);
  if(hit&&Date.now()-hit.at<ttl)return hit;
  if(inflight.has(key))return inflight.get(key);
  const host=new URL(url).host;
  const p=(async()=>{try{
      await slot(host);
      const r=await fetch(url,{signal:AbortSignal.timeout(12000),...(body?{method:'POST',headers:{'content-type':'application/json'},body}:{})});
      if(!r.ok)throw new Error('HTTP '+r.status);
      const out={data:text?await r.text():await r.json(),at:Date.now(),stale:false};
      lane[host].fails=0;cache.set(key,out);if(cache.size>80)cache.delete(cache.keys().next().value);return out;
    }catch(e){
      const l=lane[host];if(l&&!/cooling/.test(e.message)&&!/HTTP 4(00|04)/.test(e.message)){l.fails++;if(l.fails>1)l.until=Date.now()+Math.min(120000,3000*2**l.fails)}
      if(hit)return {...hit,stale:true};throw e;
    }finally{inflight.delete(key)}})();
  inflight.set(key,p);return p}
const rpc=async(method,params,ttl=60000)=>{const r=await request(RPC,{ttl,body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  if(r.data.error){cache.clear();throw new Error(r.data.error.message)}return r.data.result};

/* ---- market ---- */
async function search(q){
  const r=await request(DEX+'/latest/dex/search?q='+encodeURIComponent(q),{ttl:60000}),seen=new Map();
  for(const p of r.data.pairs||[]){if(p.chainId!=='solana')continue;const a=p.baseToken.address,liq=num(p.liquidity&&p.liquidity.usd)||0;
    if(!seen.has(a)||seen.get(a).liq<liq)seen.set(a,{address:a,name:p.baseToken.name,symbol:p.baseToken.symbol,liq,mcap:num(p.marketCap)})}
  return [...seen.values()].sort((a,b)=>(b.address===OFFICIAL)-(a.address===OFFICIAL)||b.liq-a.liq).slice(0,8)}
async function jupToken(mint){const r=await request(JUP+'/tokens/v2/search?query='+mint,{ttl:25000});return {t:(r.data||[]).find(x=>x.id===mint)||null,at:r.at,stale:r.stale}}
async function dexPair(mint){const r=await request(DEX+'/latest/dex/tokens/'+mint,{ttl:15000});
  const ps=(r.data.pairs||[]).filter(p=>p.chainId==='solana'&&p.baseToken.address===mint)
    .sort((a,b)=>(num(b.liquidity&&b.liquidity.usd)||0)-(num(a.liquidity&&a.liquidity.usd)||0));
  return {p:ps[0]||null,at:r.at,stale:r.stale}}
async function market(mint){
  const [d,j]=await Promise.allSettled([dexPair(mint),jupToken(mint)]);
  const p=d.status==='fulfilled'?d.value.p:null,t=j.status==='fulfilled'?j.value.t:null;
  if(!p&&!t){if(d.status==='rejected'&&j.status==='rejected')throw new Error('market sources unreachable');return null}
  const s24=t&&t.stats24h,x=p&&p.txns&&p.txns.h24,pick=(a,an,b,bn)=>a!==null?[a,an]:b!==null?[b,bn]:[null,null];
  const m={mint,name:(p&&p.baseToken.name)||t.name,symbol:(p&&p.baseToken.symbol)||t.symbol,pool:(p&&p.pairAddress)||(t&&t.firstPool&&t.firstPool.id)||null,
    dex:p&&p.dexId,src:{},at:Math.min(...[d,j].filter(v=>v.status==='fulfilled').map(v=>v.value.at)),stale:[d,j].some(v=>v.status==='rejected'||v.value.stale)};
  const set=(k,pair)=>{m[k]=pair[0];m.src[k]=pair[1]};
  set('price',pick(num(p&&p.priceUsd),'DEX Screener',num(t&&t.usdPrice),'Jupiter'));
  set('mcap',pick(num(p&&p.marketCap),'DEX Screener',num(t&&t.mcap),'Jupiter'));
  set('fdv',pick(num(p&&p.fdv),'DEX Screener',num(t&&t.fdv),'Jupiter'));
  set('vol24',pick(num(p&&p.volume&&p.volume.h24),'DEX Screener',s24?(num(s24.buyVolume)||0)+(num(s24.sellVolume)||0):null,'Jupiter'));
  set('liq',pick(num(p&&p.liquidity&&p.liquidity.usd),'DEX Screener',num(t&&t.liquidity),'Jupiter'));
  set('holders',[num(t&&t.holderCount),'Jupiter']);
  set('chg24',pick(num(p&&p.priceChange&&p.priceChange.h24),'DEX Screener',num(s24&&s24.priceChange),'Jupiter'));
  set('buys',pick(num(x&&x.buys),'DEX Screener',num(s24&&s24.numBuys),'Jupiter'));
  set('sells',pick(num(x&&x.sells),'DEX Screener',num(s24&&s24.numSells),'Jupiter'));
  set('created',pick(num(p&&p.pairCreatedAt),'DEX Screener',t&&t.firstPool?num(Date.parse(t.firstPool.createdAt)):null,'Jupiter'));
  m.stats=t?{m5:t.stats5m,h1:t.stats1h,h6:t.stats6h,h24:t.stats24h}:null;
  m.onCurve=!!(p&&p.dexId==='pumpfun');return m}

/* ---- candles + trades (GeckoTerminal; only real periods with trades) ---- */
const TF={'1m':['minute',1],'5m':['minute',5],'15m':['minute',15],'1H':['hour',1],'4H':['hour',4],'1D':['day',1]};
async function candles(pool,tf){const [u,a]=TF[tf];
  const r=await request(`${GT}/pools/${pool}/ohlcv/${u}?aggregate=${a}&limit=300&currency=usd&token=base`,{ttl:40000});
  const list=(r.data.data.attributes.ohlcv_list||[]).map(c=>({t:c[0]*1000,o:+c[1],h:+c[2],l:+c[3],c:+c[4],v:+c[5]})).filter(c=>c.c>0).sort((a,b)=>a.t-b.t);
  return {list,at:r.at,stale:r.stale}}
async function trades(pool,mint){const r=await request(`${GT}/pools/${pool}/trades`,{ttl:60000});
  return {list:(r.data.data||[]).map(d=>d.attributes).map(a=>({at:Date.parse(a.block_timestamp),usd:+a.volume_in_usd,
    side:a.to_token_address===mint?'buy':a.from_token_address===mint?'sell':null,wallet:a.tx_from_address,tx:a.tx_hash})),at:r.at,stale:r.stale}}

/* ---- security + holders ---- */
async function security(mint){
  const [chain,rug]=await Promise.allSettled([rpc('getAccountInfo',[mint,{encoding:'jsonParsed'}]),request(RUG+'/tokens/'+mint+'/report',{ttl:180000})]);
  const acc=chain.status==='fulfilled'&&chain.value&&chain.value.value,info=acc&&acc.data&&acc.data.parsed&&acc.data.parsed.info,r=rug.status==='fulfilled'?rug.value.data:null;
  const o={mint,at:Date.now(),chain:!!info,rug:!!r,mintAuth:info?info.mintAuthority:undefined,freezeAuth:info?info.freezeAuthority:undefined,
    program:acc?(acc.owner===TOKEN_PROGRAM?'SPL Token':'Token-2022'):null,extensions:info?(info.extensions||[]):null,
    supply:info?+info.supply/10**info.decimals:null,holders:null,top1:null,top10:null,curve:null,flags:[],poolPct:null};
  if(r){o.holders=num(r.totalHolders);o.flags=(r.risks||[]).map(x=>({name:x.name,level:x.level}));
    const known=r.knownAccounts||{},pools=new Set((r.markets||[]).flatMap(m=>[m.pubkey,m.liquidityA,m.liquidityB]).filter(Boolean));
    const isPool=h=>pools.has(h.owner)||pools.has(h.address)||/AMM|LOCKER/.test((known[h.owner]||known[h.address]||{}).type||'');
    const top=r.topHolders||[],users=top.filter(h=>!isPool(h)),poolPct=top.filter(isPool).reduce((s,h)=>s+h.pct,0),free=100-poolPct;
    if(top.length&&free>0){o.poolPct=poolPct;o.top1=users.length?Math.min(100,users[0].pct/free*100):0;o.top10=Math.min(100,users.slice(0,10).reduce((s,h)=>s+h.pct,0)/free*100)}
    const pf=(r.markets||[]).find(m=>m.marketType==='pump_fun');
    if(pf&&pf.lp&&num(pf.lp.base)!==null)o.curve=Math.max(0,Math.min(100,(CURVE_TOKENS-pf.lp.base)/CURVE_TOKENS*100))}
  return o}

/* ---- DUST Shield: one documented method for every token ---- */
const RISKY={permanentDelegate:e=>e.state&&e.state.delegate,transferHook:e=>e.state&&e.state.programId,nonTransferable:()=>true,
  transferFeeConfig:e=>{const f=e.state&&e.state.newerTransferFee;return f&&f.transferFeeBasisPoints>0},
  defaultAccountState:e=>e.state&&e.state.accountState==='frozen',pausableConfig:e=>e.state&&e.state.authority,mintCloseAuthority:e=>e.state&&e.state.closeAuthority};
function shield(sec,m,now=Date.now()){
  const C=[],add=(id,label,weight,points,value,rule,severe)=>C.push({id,label,weight,points,value,rule,severe:!!severe});
  const known=v=>v!==undefined&&v!==null;
  add('mint','Mint authority',15,sec&&sec.chain?(sec.mintAuth?0:15):null,sec&&sec.chain?(sec.mintAuth?'Active: supply can grow':'Revoked'):'Unknown','Revoked earns all points.',sec&&sec.chain&&!!sec.mintAuth);
  add('freeze','Freeze authority',15,sec&&sec.chain?(sec.freezeAuth?0:15):null,sec&&sec.chain?(sec.freezeAuth?'Active: accounts can be frozen':'Revoked'):'Unknown','Revoked earns all points.',sec&&sec.chain&&!!sec.freezeAuth);
  let bad=null;if(sec&&sec.extensions)bad=sec.extensions.filter(e=>RISKY[e.extension]&&RISKY[e.extension](e)).map(e=>e.extension);
  add('ext','Token program',10,bad?(bad.length?0:10):null,bad?sec.program+(bad.length?': '+bad.join(', '):': no transfer restrictions found'):'Unknown','Permanent delegate, transfer hook or fee, pause, default-frozen or non-transferable earn zero.',bad&&bad.length);
  const t10=sec&&sec.top10;
  add('conc','Holder concentration',20,known(t10)?(t10<=15?20:t10<=30?14:t10<=50?7:0):null,known(t10)?`Top 10 hold ${t10.toFixed(0)}% of supply outside pools`:'Unknown','Pools, bonding curve and lockers excluded. ≤15% full, ≤30% 14, ≤50% 7, above 0.');
  const liq=m&&m.liq;
  add('liq','Liquidity',20,known(liq)?(liq>=250000?20:liq>=50000?14:liq>=10000?7:0):null,known(liq)?'$'+Math.round(liq).toLocaleString('en-US'):'Unknown','≥$250K full, ≥$50K 14, ≥$10K 7, below 0.');
  const h=(m&&known(m.holders))?m.holders:sec&&sec.holders;
  add('holders','Holder base',10,known(h)?(h>=1000?10:h>=100?5:0):null,known(h)?h.toLocaleString('en-US')+' holding accounts':'Unknown','≥1,000 full, ≥100 half, below 0.');
  const age=m&&known(m.created)?(now-m.created)/864e5:null,n=m&&known(m.buys)&&known(m.sells)?m.buys+m.sells:null;
  add('act','Track record',10,age!==null&&n!==null?(age>=30?5:age>=7?3:0)+(n>=500?5:n>=50?3:0):null,age!==null&&n!==null?`${age<1?Math.max(1,Math.round(age*24))+' h':Math.floor(age)+' d'} old · ${n} swaps in 24h`:'Unknown','Age ≥30d 5 (≥7d 3) plus 24h swaps ≥500 5 (≥50 3).');
  const have=C.filter(c=>c.points!==null),cover=have.reduce((s,c)=>s+c.weight,0);
  let score=cover>=70?Math.round(have.reduce((s,c)=>s+c.points,0)/cover*100):null;
  const severe=C.some(c=>c.severe);if(score!==null&&severe)score=Math.min(score,40);
  const label=score===null?'Insufficient data':score>=80?'Fewer risk flags':score>=60?'Use caution':'High risk factors';
  return {checks:C,coverage:cover,score,label,severe,flags:sec?sec.flags:[],at:sec&&sec.at}}

/* ---- momentum + large swaps ---- */
function momentum(m){
  const s=m&&m.stats;if(!s||!s.h24)return null;
  const vol=x=>x?(num(x.buyVolume)||0)+(num(x.sellVolume)||0):0,v24=vol(s.h24),v1=vol(s.h1),enough=v24>=1000;
  const tot=(num(s.h24.buyVolume)||0)+(num(s.h24.sellVolume)||0);
  return {enough,v24,v1,accel:enough?v1/(v24/24):null,buyShare:tot?s.h24.buyVolume/tot*100:null,traders:num(s.h24.numTraders),
    liqChg:num(s.h24.liquidityChange),holderChg:num(s.h24.holderChange),chg1:num(s.h1&&s.h1.priceChange),chg24:num(s.h24.priceChange),organic:num(s.h24.numOrganicBuyers)}}
const largeThreshold=liq=>Math.max(500,(liq||0)*.005);

/* ---- market pulse ---- */
async function pulse(){
  const [j,c,n]=await Promise.allSettled([request(JUP+'/tokens/v2/toptrending/1h?limit=6',{ttl:240000}),request(CG+'/search/trending',{ttl:300000}),request(NEWS,{ttl:600000,text:true})]);
  const out=[];
  if(j.status==='fulfilled')for(const t of j.value.data.slice(0,5))out.push({kind:'Trending on Solana',title:`${t.symbol} · ${t.name}`,change:num(t.stats1h&&t.stats1h.priceChange),window:'1h',mint:t.id,source:'Jupiter'});
  if(c.status==='fulfilled')for(const {item:i} of (c.value.data.coins||[]).slice(0,4))out.push({kind:'Trending searches',title:`${i.symbol} · ${i.name}`,change:num(i.data&&i.data.price_change_percentage_24h&&i.data.price_change_percentage_24h.usd),window:'24h',source:'CoinGecko'});
  if(n.status==='fulfilled'){const x=new DOMParser().parseFromString(n.value.data,'text/xml');
    [...x.querySelectorAll('item')].slice(0,4).forEach(i=>{const link=(i.querySelector('link')||{}).textContent||'',date=Date.parse((i.querySelector('pubDate')||{}).textContent);
      if(/^https:\/\/solana\.com\//.test(link.trim()))out.push({kind:'Solana news',title:i.querySelector('title').textContent.trim().slice(0,120),link:link.trim(),date,source:'solana.com'})})}
  return {items:out,failed:[j,c,n].filter(v=>v.status==='rejected').length}}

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
async function wallet(owner){
  if(!isAddress(owner))throw new Error('That is not a valid Solana address.');
  const [bal,hold]=await Promise.all([rpc('getBalance',[owner],30000),request(JUP+'/ultra/v1/holdings/'+owner,{ttl:30000})]);
  const accts=Object.entries(hold.data.tokens||{}).flatMap(([mint,l])=>l.map(a=>({mint,...a})));
  const zero=accts.filter(a=>a.amount==='0'),held=accts.filter(a=>a.amount!=='0');
  const groups={closable:[],blocked:[],review:[],unknown:[],holding:[]};
  for(let i=0;i<Math.min(zero.length,300);i+=100){const part=zero.slice(i,i+100);
    try{const r=await rpc('getMultipleAccounts',[part.map(a=>a.account),{encoding:'jsonParsed'}],30000);
      part.forEach((a,k)=>{const x=r.value[k];if(x)groups[classify(x,owner)].push({...a,lamports:x.lamports})})}
    catch(e){groups.unknown.push(...part)}}
  groups.unknown.push(...zero.slice(300));
  const mints=[...new Set([...held.map(a=>a.mint),'So11111111111111111111111111111111111111112'])].slice(0,100),price={},meta={};
  const jobs=[];for(let i=0;i<mints.length;i+=50)jobs.push(request(JUP+'/price/v3?ids='+mints.slice(i,i+50).join(','),{ttl:60000}).then(r=>Object.assign(price,r.data)).catch(()=>{}));
  jobs.push(request(JUP+'/tokens/v2/search?query='+mints.join(','),{ttl:120000}).then(r=>r.data.forEach(t=>meta[t.id]=t)).catch(()=>{}));
  await Promise.all(jobs);
  const sol=bal.value/1e9,solPrice=num((price['So11111111111111111111111111111111111111112']||{}).usdPrice);
  const by={};for(const a of held){const h=by[a.mint]||(by[a.mint]={mint:a.mint,amount:0,frozen:false});h.amount+=+a.uiAmountString;h.frozen=h.frozen||a.isFrozen}
  const tokens=Object.values(by).map(h=>{const p=num((price[h.mint]||{}).usdPrice),t=meta[h.mint]||{};
    return {...h,symbol:t.symbol||h.mint.slice(0,4)+'…',verified:!!t.isVerified,value:p===null?null:p*h.amount,suspicious:h.frozen||(p===null&&!t.isVerified)}}).sort((a,b)=>(b.value||0)-(a.value||0));
  const tokenValue=tokens.reduce((s,t)=>s+(t.value||0),0),total=(solPrice===null?0:sol*solPrice)+tokenValue;
  return {owner,sol,solPrice,tokens,total:solPrice===null?null:total,priceable:tokens.filter(t=>t.value!==null).length,
    small:tokens.filter(t=>t.value!==null&&t.value<1),unpriced:tokens.filter(t=>t.value===null),suspicious:tokens.filter(t=>t.suspicious),
    zero:zero.length,closable:groups.closable.length,blocked:groups.blocked.length,review:groups.review.length+groups.unknown.length,
    rent:groups.closable.reduce((s,a)=>s+a.lamports,0)/1e9,topShare:total>0?Math.max(sol*(solPrice||0),...tokens.map(t=>t.value||0))/total*100:null,at:Date.now()}}

window.DustCore={OFFICIAL,TF,isAddress,search,market,candles,trades,security,shield,momentum,largeThreshold,pulse,wallet,classify,request};
})();
