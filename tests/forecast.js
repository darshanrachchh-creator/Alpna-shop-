/* daily summaries + forecasts: 120 days of bills with a weekday pattern and a rising trend.
   Summaries must equal the bills exactly, the backfill must keep to its read budget and read each day once,
   the forecast must find the weekday pattern, and "buy" must take the stock off. */
const {chromium}=require('playwright');const fs=require('fs'),assert=require('assert');
const fake=fs.readFileSync('tests/fake.js','utf8');
const iso=ms=>{const d=new Date(ms);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const r2=n=>Math.round(n*100)/100,r3=n=>Math.round(n*1000)/1000;
/* ---- sample history: Sundays and Saturdays busy, Tuesdays quiet, slowly rising, two closed days ---- */
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
const FR=[['APPLE','AP-ROYAL','Kg',200],['KIWI','KV-GOLD','Box',320],['BANANA','BN-ROBUSTA','Kg',60],['POMEGRANATE','PM-BHAGWA','Kg',180]];
const WK=[1.5,1,.6,1,1,1.05,1.4];const DAYS=120;const now=Date.now(),t0=new Date(now);t0.setHours(0,0,0,0);
const bills={},byDay={};let no=0;const closed=new Set([iso(t0.getTime()-40*864e5),iso(t0.getTime()-75*864e5)]);
for(let i=DAYS;i>=0;i--){const ds=new Date(t0);ds.setDate(ds.getDate()-i);const d=iso(ds.getTime());byDay[d]=[];if(closed.has(d))continue;
  const today=i===0,trend=1+.004*(DAYS-i),n=today?3:Math.round(9*WK[ds.getDay()]*trend+(rnd()-.5)*2);
  for(let j=0;j<n;j++){const ms=ds.getTime()+(today?(8+j*.3):(9+rnd()*11))*36e5;if(today&&ms>now-6e4)continue;no++;const its=[];const k=1+Math.floor(rnd()*3);
    for(let x=0;x<k;x++){const f=FR[Math.floor(rnd()*FR.length)],q=f[2]==='Kg'?Math.round((.5+rnd()*2.5)*4)/4:1+Math.floor(rnd()*2);its.push({lineId:(j%7===3?'ordline-':'line-')+no+'-'+x,lineNo:x+1,fruit:f[0],subColumn:f[1],quantity:q,unit:f[2],rate:f[3],amount:r2(q*f[3])})}
    if(j%11===5)its.push({lineId:'line-'+no+'-d',fruit:'DISCOUNT',subColumn:'DISCOUNT',quantity:1,unit:'',rate:-20,amount:-20});
    const tot=r2(its.reduce((a,x)=>a+x.amount,0)),kind=j%6;const b={rcptNo:'R'+no,date:d,createdAtMs:Math.round(ms),timestamp:new Date(ms).toISOString(),items:its,totalAmount:tot,subtotal:tot,taxAmount:0,gstPercent:0,itemCount:its.length,profileName:'Owner'};
    if(kind===0||kind===3)Object.assign(b,{paymentMode:'CASH',paidMode:'CASH',paymentStatus:'PAID',creditAmount:0,paidNowAmount:tot});
    else if(kind===1||kind===4)Object.assign(b,{paymentMode:'GPAY',paidMode:'GPAY',paymentStatus:'PAID',creditAmount:0,paidNowAmount:tot});
    else if(kind===2){const cr=r2(tot/2);Object.assign(b,{paymentMode:'SPLIT (CASH + CREDIT)',paidMode:'CASH',paymentStatus:'CREDIT_PARTIAL',creditAmount:cr,paidNowAmount:r2(tot-cr),customerName:'Mehta',customerPhone:'9800000001'})}
    else Object.assign(b,(i%9===4&&j===5)?{paymentMode:'PENDING',paidMode:'PENDING',paymentStatus:'PENDING',creditAmount:0,paidNowAmount:0}:{paymentMode:'CREDIT',paidMode:'CASH',paymentStatus:'CREDIT_PARTIAL',creditAmount:tot,paidNowAmount:0,customerName:'Shah',customerPhone:'9800000002'});
    const id='b'+no;bills['artifacts/alpna-fruit-pos/public/data/fruit_bills/'+id]=b;byDay[d].push(Object.assign({id},b))}}
const COST0=t0.getTime()-200*864e5,COST1=t0.getTime()-30*864e5;const COSTS={'APPLE::AP-ROYAL':[{t:COST0,c:150},{t:COST1,c:160}]};
const costAt=(k,ms)=>{const h=COSTS[k];if(!h)return null;let c=h[0].c;h.forEach(x=>{if(x.t<=ms)c=x.c});return c};
/* the same sums, worked out here independently */
function want(d){const o={n:0,t:0,cash:0,gpay:0,cr:0,pd:0,pn:0,od:0,ob:0,ct:0,c:0,ca:0,f:{}};(byDay[d]||[]).forEach(b=>{const t=b.totalAmount;if(b.paymentStatus==='PENDING'){o.pd+=t;o.pn++;return}o.n++;o.t+=t;o.cr+=b.creditAmount;const paid=t-b.creditAmount;if(paid>0){if(/GPAY/.test(b.paidMode))o.gpay+=paid;else o.cash+=paid}
  const ord=b.items.some(x=>/^ordline-/.test(x.lineId));if(ord){o.od+=t;o.ob++}else o.ct+=t;const seen={};
  b.items.forEach(x=>{if(x.fruit==='DISCOUNT')return;const k=x.fruit+'::'+x.subColumn,y=o.f[k]=o.f[k]||[0,0,costAt(k,b.createdAtMs)==null?-1:0,0];y[0]+=x.quantity;y[1]+=x.amount;const c=costAt(k,b.createdAtMs);if(c!=null)y[2]+=x.quantity*c;if(!seen[k]){seen[k]=1;y[3]++}})});
  Object.values(o.f).forEach(y=>{y[0]=r3(y[0]);y[1]=r2(y[1]);if(y[2]>=0){y[2]=r2(y[2]);o.c+=y[2];o.ca+=y[1]}});['t','cash','gpay','cr','pd','od','ct','c','ca'].forEach(k=>o[k]=r2(o[k]));return o}
(async()=>{const b=await chromium.launch(),errs=[];
const c=await b.newContext({viewport:{width:360,height:800}});
await c.route('**/*',r=>{const u=r.request().url();if(u==='http://t.local/pos')return r.fulfill({contentType:'text/html',body:fs.readFileSync('pos/index.html','utf8')});if(u.startsWith('http://t.local'))return r.fulfill({body:''});return r.abort()});
c.on('page',p=>{p.on('pageerror',e=>{if(p.url().startsWith('http://t.local'))errs.push(e.message)})});await c.addInitScript(fake);
await c.addInitScript(()=>{localStorage.alpna_lock='0';localStorage.fruit_pos_firebase_cfg_v5=JSON.stringify({apiKey:'b',projectId:'billproj'})});
const pos=await c.newPage();await pos.addInitScript(()=>{window.ALPNA_APP='owner'});await pos.goto('http://t.local/pos');
await pos.evaluate(B=>{localStorage.FDB_billproj=JSON.stringify(Object.assign(JSON.parse(localStorage.FDB_billproj||'{}'),B))},bills);await pos.reload();await pos.waitForTimeout(1500);
await pos.click('[data-a=unlock]');await pos.fill('#secureLoginPassword','AFC9758');await pos.click('#secureLoginForm button[type=submit]');await pos.waitForTimeout(1300);
await pos.fill('#wsCfg','const firebaseConfig = {apiKey:"s", projectId:"shopproj", authDomain:"x.firebaseapp.com"};');await pos.click('[data-a=cfg]');await pos.waitForTimeout(200);
await pos.evaluate(C=>{const a=JSON.parse(localStorage.FDB_shopproj||'{}');a['private/costs']=C;a['shop/live']={items:{'APPLE::AP-ROYAL':{f:'APPLE',s:'AP-ROYAL',u:'Kg',p:210,on:true,n:'Royal Gala apple'},'KIWI::KV-GOLD':{f:'KIWI',s:'KV-GOLD',u:'Box',p:330,on:true}},settings:{name:'Alpna',open:true}};localStorage.FDB_shopproj=JSON.stringify(a)},COSTS);
await pos.fill('#wsE','o@x.in');await pos.fill('#wsP','pw');await pos.click('#wsLogin .p');await pos.waitForTimeout(800);
const sdb=()=>pos.evaluate(()=>JSON.parse(localStorage.FDB_shopproj||'{}'));const reads=()=>pos.evaluate(()=>(JSON.parse(localStorage.alpna_drd||'{"n":0}')).n);
const td=iso(now),yd=iso(t0.getTime()-864e5+12*36e5);
/* the minute tick: today and yesterday straight from the POS, no reads; then two past days */
const until=async(f,ms,what)=>{const e=Date.now()+ms;while(Date.now()<e){if(await f())return;await pos.waitForTimeout(400)}throw new Error('timed out: '+what)};
await until(async()=>{const a=await sdb();return a['daily/'+td]&&a['daily/'+yd]},30000,'today and yesterday summaries');
let a=await sdb();assert.equal(a['daily/'+td].t,want(td).t,'today from the POS');assert.equal(a['daily/'+yd].t,want(yd).t,'yesterday from the POS');
await until(async()=>Object.keys(await sdb()).filter(k=>/^daily\//.test(k)).length>=4,20000,'two past days filled by the tick');
console.log('tick ok: today, yesterday and 2 past days');
/* the budget: a small limit stops the build and says so */
await pos.evaluate(()=>window.__awFc.bud(300));
await pos.click('[data-t=set]');await pos.click('[data-a=setv][data-v=check]');await pos.waitForTimeout(300);assert((await pos.textContent('#ws')).includes('Daily summaries'),'card in Settings → Check');
/* ready to open: the checklist, the admin password button, and the shop link worked out from the hosted address */
let ck=await pos.textContent('#ws');assert(/Ready to open\? \d of 9/.test(ck)&&ck.includes('Admin password changed on this phone')&&ck.includes('Shop rules are the latest'),'launch checklist');
await pos.click('[data-a=admpw]');await pos.waitForTimeout(300);assert(await pos.isVisible('#newAdminPassInput'),'change admin password opens');await pos.click('#closeChangeAdminPassBtn');
const U=await pos.evaluate(()=>{const f=window.__awFc.autoUrlOf;return[f('https:','alpna-fruit.x.workers.dev','/owner/'),f('https:','me.github.io','/Alpna-shop-/docs/owner/'),f('https:','a.b','/pos/index.html'),f('http:','t.local','/owner/'),f('https:','localhost','/owner/'),f('https:','a.b','/')]});
assert.deepEqual(U,['https://alpna-fruit.x.workers.dev/','https://me.github.io/Alpna-shop-/docs/','https://a.b/','','','']);console.log('launch checklist and shop link ok');
await pos.click('[data-a=dbuild]');await until(async()=>/limit/.test(await pos.textContent('#ws')),30000,'stops at the limit');
const r1=await reads(),big=Math.max(...Object.values(byDay).map(l=>l.length));assert(r1<=300+big,'stayed within the budget: '+r1);console.log('budget ok:',r1,'reads with a limit of 300');
await pos.evaluate(()=>window.__awFc.bud(12000));await pos.click('[data-a=dbuild]');
await until(async()=>/Every day from your first bill is summarised/.test(await pos.textContent('#ws')),120000,'history built');
/* every past day read once: one read per bill, one per empty day, one for the first bill */
const older=Object.keys(byDay).filter(d=>d<yd),need=older.reduce((s,d)=>s+Math.max(1,byDay[d].length),0)+1,r2_=await reads();
assert.equal(r2_,need,'each past day read once: '+r2_+' vs '+need);assert(r2_<12000);console.log('backfill ok:',older.length,'past days,',r2_,'reads');
/* the summaries equal the bills */
a=await sdb();let days=0;for(const d of Object.keys(byDay)){const x=a['daily/'+d],w=want(d);assert(x,'summary for '+d);for(const k of ['n','t','cash','gpay','cr','pd','pn','od','ob','ct','c','ca'])assert.equal(x[k],w[k],d+' '+k+': '+x[k]+' vs '+w[k]);
  assert.deepEqual(Object.keys(x.f).sort(),Object.keys(w.f).sort(),d+' fruit');for(const k in w.f)assert.deepEqual(x.f[k].slice(0,4),w.f[k],d+' '+k);assert.equal(x.wd,new Date(d+'T12:00').getDay());assert.equal(x.v,1);
  assert.equal(r2(x.hr.reduce((s,v)=>s+v,0)),x.t,d+' hours add up');if(closed.has(d))assert.equal(x.n,0);days++}
console.log('summaries ok:',days,'days equal the bills (money by payment, counter/orders, every fruit, cost and profit)');
/* a bill deleted on a past day: that day is read again on the next tick */
const dd=Object.keys(byDay).filter(d=>d<iso(t0.getTime()-10*864e5)&&byDay[d].length>2)[0],gone=byDay[dd].pop();
await pos.evaluate(([id,d])=>{const a=JSON.parse(localStorage.FDB_billproj);delete a['artifacts/alpna-fruit-pos/public/data/fruit_bills/'+id];localStorage.FDB_billproj=JSON.stringify(a);const l=JSON.parse(localStorage.alpna_ddirty||'[]');l.push(d);localStorage.alpna_ddirty=JSON.stringify(l);window.__awFc.DY.at=0},[gone.id,dd]);
await until(async()=>{const x=(await sdb())['daily/'+dd];return x&&x.t===want(dd).t},20000,'changed day read again');console.log('changed day ok:',dd);
/* a new bill today: today's summary follows within the minute */
const nb={rcptNo:'RX',date:td,createdAtMs:Date.now()-1000,items:[{lineId:'line-x',fruit:'KIWI',subColumn:'KV-GOLD',quantity:2,unit:'Box',rate:320,amount:640}],totalAmount:640,paymentMode:'CASH',paidMode:'CASH',paymentStatus:'PAID',creditAmount:0};byDay[td].push(Object.assign({id:'bx'},nb));
await pos.evaluate(B=>{const a=JSON.parse(localStorage.FDB_billproj);a['artifacts/alpna-fruit-pos/public/data/fruit_bills/bx']=B;localStorage.FDB_billproj=JSON.stringify(a)},nb);await pos.waitForTimeout(1500);await pos.evaluate(()=>{window.__awFc.DY.at=0});
await until(async()=>{const x=(await sdb())['daily/'+td];return x&&x.t===want(td).t},20000,'today rewritten');console.log('today rewritten ok');
/* the forecast */
const R=await pos.evaluate(()=>{const R=window.__awFc.now();return{days:R.days,f:R.W.f,conf:R.conf,err:R.err,tom:R.tom,fruit:R.fruit.map(x=>({k:x.k,tq:x.tq,rem:x.rem,u:x.u})),month:R.month,fest:window.__awFc.festOn('2026-11-06'),utt:window.__awFc.festOn('2027-01-14')}});
assert(R.days>=110,'days '+R.days);assert(R.f[0]>1.25&&R.f[6]>1.2,'busy weekend found: '+R.f.map(v=>v.toFixed(2)));assert(R.f[2]<.75,'quiet Tuesday found: '+R.f[2].toFixed(2));
for(const i of [1,3,4])assert(Math.abs(R.f[i]-1)<.2,'ordinary weekday near 100%: '+i+' '+R.f[i].toFixed(2));
assert(/medium|high/.test(R.conf),'confidence '+R.conf+' err '+R.err);assert(R.fest.includes('Diwali')&&R.utt.includes('Uttarayan'),'festival days');
const tw=new Date(R.tom.d+'T12:00').getDay(),lastSame=Object.keys(byDay).filter(d=>new Date(d+'T12:00').getDay()===tw&&!closed.has(d)&&d<td).slice(-4).map(d=>want(d).t),avgSame=lastSame.reduce((s,v)=>s+v,0)/lastSame.length;
assert(Math.abs(R.tom.v/avgSame-1)<.35,'tomorrow '+Math.round(R.tom.v)+' near recent same weekdays '+Math.round(avgSame));
console.log('forecast ok: weekday factors',R.f.map(v=>Math.round(v*100)+'%').join(' '),'confidence',R.conf,'tomorrow',Math.round(R.tom.v));
/* buy = tomorrow + what still sells today - stock; enough stock = 0; no stock count = no number */
const B=await pos.evaluate(()=>{const F=window.__awFc,ST={'APPLE::AP-ROYAL':3,'KIWI::KV-GOLD':500};const DY=F.DY,R=F.fcAll(DY.m,DY.m[Object.keys(DY.m).sort().pop()],k=>k in ST?ST[k]:null,Date.now());return R.fruit.map(x=>({k:x.k,tq:x.tq,rem:x.rem,st:x.st,buy:x.buy,u:x.u,want:x.st==null?null:F.rupq(Math.max(0,x.tq+x.rem-x.st),x.u)}))});
const ap=B.find(x=>x.k==='APPLE::AP-ROYAL'),kw=B.find(x=>x.k==='KIWI::KV-GOLD'),bn=B.find(x=>x.k==='BANANA::BN-ROBUSTA');
assert(ap&&ap.buy>0&&ap.buy===ap.want&&ap.buy>=ap.tq+ap.rem-3-1e-9&&ap.buy<ap.tq+ap.rem-3+.5,'apple buy '+JSON.stringify(ap));assert.equal(kw.buy,0,'kiwi: enough stock');assert.equal(bn.buy,null,'banana: no stock count');
B.forEach(x=>{if(x.st!=null)assert.equal(x.buy,x.want,x.k)});console.log('buy ok: apple',ap.buy,'kg for',ap.tq.toFixed(2),'+',ap.rem.toFixed(2),'less 3 in stock; kiwi 0');
/* the Forecast screen at 360 px */
await pos.click('[data-t=ins]');await pos.waitForTimeout(600);await pos.click('[data-a=insrc][data-v=fc]');await pos.waitForTimeout(800);const tx=await pos.textContent('#ws');
for(const s of ['Tomorrow,','Today\'s advice','What to buy for','This week','Busy days','Trend','Festivals and seasons','Same week last year','Online customers','How sure'])assert(tx.includes(s),'forecast shows '+s);
const ov=await pos.evaluate(()=>{const w=document.getElementById('ws');const bad=[];w.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>window.innerWidth+1)bad.push(e.tagName+'.'+e.className)});return bad.slice(0,5)});assert.deepEqual(ov,[],'nothing wider than the phone');
await pos.screenshot({path:'/tmp/fc360.png',fullPage:false});
assert.deepEqual(errs,[],'page errors: '+errs.join(' | '));await b.close();console.log('FORECAST OK')})().catch(e=>{console.error(e);process.exit(1)});
