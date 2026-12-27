/* One shared live data controller. It listens to the Solana blockchain itself over a public
   websocket and reads the price out of the pool accounts. No number is ever invented: if a pool
   type cannot be read, or the reading disagrees with the published price, it is not used. */
(()=>{
const WS='wss://solana-rpc.publicnode.com',HTTP='https://solana-rpc.publicnode.com';
const SOL='So11111111111111111111111111111111111111112',USD=['EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v','Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB'];
const AMM={pumpswap:'pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA',ray4:'675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8',cpmm:'CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C',
  whirl:'whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc',clmm:'CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK',curve:'6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P'};
const ALPHA='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function b58(b){let n=0n;for(const x of b)n=(n<<8n)|BigInt(x);let s='';while(n){s=ALPHA[Number(n%58n)]+s;n/=58n}for(const x of b){if(x)break;s='1'+s}return s}
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const uint=(b,o,len)=>{let x=0n;for(let i=len-1;i>=0;i--)x=(x<<8n)|BigInt(b[o+i]);return x};
const key=(b,o)=>b58(b.subarray(o,o+32));
const rpc=async(method,params)=>{const r=await fetch(HTTP,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();if(j.error)throw new Error(j.error.message);return j.result};

/* how to read each supported pool: which accounts to watch and how to turn them into a ratio */
async function layout(pool,mint){
  const a=(await rpc('getAccountInfo',[pool,{encoding:'base64'}])).value;if(!a)return null;
  const b=bytes(a.data[0]),o=a.owner;
  if(o===AMM.whirl||o===AMM.clmm){const w=o===AMM.whirl,A=key(b,w?101:73),B=key(b,w?181:105),at=w?65:253;if(A!==mint&&B!==mint)return null;
    const isA=A===mint;return {accounts:[pool],quote:isA?B:A,first:[b],ratio:([d])=>{const s=Number(uint(d,at,16))/2**64,p=s*s;return isA?p:1/p}}}
  if(o===AMM.curve)return {accounts:[pool],quote:SOL,first:[b],ratio:([d])=>Number(uint(d,16,8))/Number(uint(d,8,8))};
  const cp=o===AMM.pumpswap?[43,75,139,171]:o===AMM.ray4?[400,432,336,368]:o===AMM.cpmm?[168,200,72,104]:null;if(!cp)return null;
  const m0=key(b,cp[0]),m1=key(b,cp[1]);if(m0!==mint&&m1!==mint)return null;
  const flip=m1===mint,vaults=[key(b,cp[flip?3:2]),key(b,cp[flip?2:3])];
  const v=(await rpc('getMultipleAccounts',[vaults,{encoding:'base64'}])).value;if(!v[0]||!v[1])return null;
  return {accounts:vaults,quote:flip?m0:m1,cp:true,first:v.map(x=>bytes(x.data[0])),ratio:([x,y])=>Number(uint(y,64,8))/Number(uint(x,64,8))}}

const feeds=new Map(),subs=new Map(),bySub=new Map(),listeners=new Set();
let ws=null,backoff=1,timer=0,nextId=1,lastMsg=0,events=0,lastEvent=0,solUsd=null,enabled=false;
const state=()=>!enabled?'off':!ws||ws.readyState!==1?'connecting':Date.now()-lastMsg>45000?'quiet':'live';
const emit=(type,data)=>{for(const f of listeners)try{f(type,data)}catch(e){console.warn(e)}};
function send(account){const id=nextId++;subs.get(account).req=id;ws.send(JSON.stringify({jsonrpc:'2.0',id,method:'accountSubscribe',params:[account,{encoding:'base64',commitment:'confirmed'}]}))}
function connect(){
  if(!enabled||document.hidden||(ws&&ws.readyState<2))return;clearTimeout(timer);
  try{ws=new WebSocket(WS)}catch(e){return retry()}
  ws.onopen=()=>{lastMsg=Date.now();bySub.clear();for(const [acct,s] of subs){s.sub=null;send(acct)}emit('status',state())};
  ws.onmessage=m=>{let j;try{j=JSON.parse(m.data)}catch(e){return}lastMsg=Date.now();backoff=1;
    if(j.id&&typeof j.result==='number'){for(const [acct,s] of subs)if(s.req===j.id){s.sub=j.result;bySub.set(j.result,acct)}return}
    if(j.method!=='accountNotification')return;
    const acct=bySub.get(j.params.subscription),s=acct&&subs.get(acct);if(!s)return;
    const data=j.params.result.value&&j.params.result.value.data[0];if(!data||data===s.data)return;/* duplicate */
    s.data=data;const d=bytes(data),slot=j.params.result.context.slot;
    for(const f of s.feeds){f.state[f.L.accounts.indexOf(acct)]=d;f.slot=slot;clearTimeout(f.t);f.t=setTimeout(()=>read(f),250)}};
  ws.onclose=()=>{ws=null;emit('status',state());retry()};ws.onerror=()=>{}}
function retry(){clearTimeout(timer);if(!enabled||document.hidden)return;timer=setTimeout(connect,Math.min(30000,1000*backoff));backoff*=2}
function drop(){clearTimeout(timer);if(ws){ws.onclose=null;ws.close();ws=null}}
const quoteUsd=q=>q===SOL?solUsd:USD.includes(q)?1:null;
function read(f){
  const qu=f.sol?1:quoteUsd(f.L.quote);if(!qu)return;
  const raw=f.L.ratio(f.state);if(!(raw>0)||!isFinite(raw))return;
  const price=raw*f.k*qu;if(f.sol)solUsd=price;
  /* for two-vault pools a swap moves the two balances in opposite directions */
  let trade=null;
  if(f.L.cp){const base=Number(uint(f.state[0],64,8)),q=Number(uint(f.state[1],64,8));
    if(f.prev){const db=base-f.prev[0],dq=q-f.prev[1];if(db*dq<0){trade={side:dq>0?'buy':'sell',usd:Math.abs(dq)/10**(f.L.quote===SOL?9:6)*qu};
      f.flow[trade.side]+=trade.usd;f.flow[trade.side+'s']++}}
    f.prev=[base,q]}
  events++;lastEvent=Date.now();
  if(f.price===price&&!trade)return;const prev=f.price;f.price=price;
  emit('tick',{pool:f.pool,mint:f.mint,price,prev,trade,flow:f.flow,cp:!!f.L.cp,at:Date.now(),slot:f.slot})}

/* start following a pool; restPrice is the published price used to check the reading */
async function watch(pool,mint,restPrice,{sol=false}={}){
  if(feeds.has(pool))return true;if(!pool||!mint||!(restPrice>0))return false;
  const slot={pool,pending:true};feeds.set(pool,slot);
  try{
    const L=await layout(pool,mint);if(!L)throw new Error('unsupported pool type');
    const qu=sol?1:quoteUsd(L.quote);if(!qu){throw new Error('quote price not known yet')}
    const raw=L.ratio(L.first),k=restPrice/(raw*qu),p=Math.log10(k);
    /* the only difference allowed is the two tokens' decimals (a power of ten) */
    if(!(k>0)||Math.abs(p-Math.round(p))>Math.log10(1.12))throw new Error('on-chain reading disagrees with the published price');
    if(feeds.get(pool)!==slot)return false;
    const f={pool,mint,L,sol,k:sol?10**Math.round(p):k,state:L.first.slice(),price:null,prev:null,flow:{buy:0,sell:0,buys:0,sells:0}};
    feeds.set(pool,f);
    for(const acct of L.accounts){let s=subs.get(acct);if(!s){s={feeds:new Set(),sub:null};subs.set(acct,s);s.feeds.add(f);if(ws&&ws.readyState===1)send(acct)}else s.feeds.add(f)}
    read(f);return true
  }catch(e){if(feeds.get(pool)===slot)feeds.delete(pool);return false}}
function unwatch(pool){const f=feeds.get(pool);if(!f)return;feeds.delete(pool);if(f.pending)return;clearTimeout(f.t);
  for(const acct of f.L.accounts){const s=subs.get(acct);if(!s)continue;s.feeds.delete(f);if(!s.feeds.size){if(ws&&ws.readyState===1&&s.sub!==null)ws.send(JSON.stringify({jsonrpc:'2.0',id:nextId++,method:'accountUnsubscribe',params:[s.sub]}));bySub.delete(s.sub);subs.delete(acct)}}}

setInterval(()=>{if(!enabled||document.hidden)return;if(state()==='quiet'){drop();connect()}emit('status',state())},5000);
document.addEventListener('visibilitychange',()=>{if(!enabled)return;document.hidden?drop():connect()});
window.DustLive={watch,unwatch,on:f=>listeners.add(f),start(){enabled=true;connect()},info:()=>({state:state(),events,lastEvent,solUsd,feeds:[...feeds.values()].filter(f=>!f.pending).length}),has:p=>{const f=feeds.get(p);return !!f&&!f.pending}};
})();
