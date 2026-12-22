/* delivery: slots, pins, saved addresses, the Delivery view, the driver's list, delivered → billed at the POS */
const {chromium}=require('playwright');const fs=require('fs'),assert=require('assert');
const fake=fs.readFileSync('tests/fake.js','utf8'),PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64');
const iso=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
(async()=>{const b=await chromium.launch(),errs=[];
const mk=async map=>{const c=await b.newContext({viewport:{width:390,height:800},geolocation:{latitude:22.31,longitude:70.81},permissions:['geolocation']});
  await c.route('**/*',r=>{const u=r.request().url();if(u==='http://t.local/pos')return r.fulfill({contentType:'text/html',body:fs.readFileSync('pos/index.html','utf8')});
    if(u==='http://t.local/shop')return r.fulfill({contentType:'text/html',body:fs.readFileSync('index.html','utf8').replace(/var SHOP_FIREBASE_CONFIG = [^;]*;/,'var SHOP_FIREBASE_CONFIG = {apiKey:"s",projectId:"shopproj"};')});
    const m=u.match(/^http:\/\/t\.local\/vendor\/leaflet\/(leaflet\.(js|css))$/);if(m)return map?r.fulfill({contentType:m[2]==='js'?'text/javascript':'text/css',body:fs.readFileSync('pos/vendor/leaflet/'+m[1],'utf8')}):r.fulfill({status:404,body:''});
    if(/tile\.openstreetmap\.org/.test(u))return r.fulfill({contentType:'image/png',body:PNG});if(u.startsWith('http://t.local'))return r.fulfill({body:''});return r.abort()});
  c.on('page',p=>{p.on('pageerror',e=>{if(p.url().startsWith('http://t.local'))errs.push(e.message)})});await c.addInitScript(fake);await c.addInitScript(()=>{localStorage.alpna_lock='0';localStorage.fruit_pos_firebase_cfg_v5=JSON.stringify({apiKey:'b',projectId:'billproj'})});
  /* the test pages are plain http, where browsers refuse location: stand in for the phone's GPS */
  await c.addInitScript(()=>{Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:ok=>setTimeout(()=>ok({coords:{latitude:22.31,longitude:70.81}}),50)}})});return c};
const c=await mk(true);
/* the route: nearest first, the farthest last, 2-opt gives the shortest path for a small set */
const pos=await c.newPage();await pos.addInitScript(()=>{window.ALPNA_APP='owner'});await pos.goto('http://t.local/pos');await pos.waitForTimeout(1500);
const rt=await pos.evaluate(()=>{const R=window.__awRoute,S={lat:22.30,lng:70.80},P=[[22.305,70.812],[22.318,70.801],[22.309,70.83],[22.33,70.81],[22.36,70.86]].map((p,i)=>({id:'s'+i,pin:{lat:p[0],lng:p[1]}}));
  const r=R.routeOf(S,P),len=l=>{let a=S,t=0;l.forEach(s=>{t+=R.kmOf(a,s.pin);a=s.pin});return t},far=P.reduce((b,s)=>R.kmOf(S,s.pin)>R.kmOf(S,b.pin)?s:b);
  let best=1e9;const perm=(a,k)=>{if(k===a.length){if(a[a.length-1]===far)best=Math.min(best,len(a));return}for(let i=k;i<a.length;i++){[a[k],a[i]]=[a[i],a[k]];perm(a,k+1);[a[k],a[i]]=[a[i],a[k]]}};perm(P.slice(),0);
  const nopin=R.routeOf(S,P.concat([{id:'np',pin:null}]));return{ids:r.map(s=>s.id),last:r[r.length-1].id,far:far.id,len:len(r),best,np:nopin[nopin.length-1].id,links:R.routeLinks(S,Array.from({length:12},(_,i)=>({pin:{lat:22.3+i/100,lng:70.8}}))).length}});
assert.equal(rt.ids.length,5);assert.equal(rt.last,rt.far,'farthest stop last');assert(Math.abs(rt.len-rt.best)<1e-6,'2-opt route is the shortest: '+rt.len+' vs '+rt.best);assert.equal(rt.np,'np','stops without a pin go last');assert.equal(rt.links,2,'12 stops: two route links');console.log('route ok',rt.ids.join(' '));
/* owner app: unlock, link the shop */
await pos.click('[data-a=unlock]');await pos.fill('#secureLoginPassword','AFC9758');await pos.click('#secureLoginForm button[type=submit]');await pos.waitForTimeout(1300);
await pos.fill('#wsCfg','const firebaseConfig = {apiKey:"s", projectId:"shopproj", authDomain:"x.firebaseapp.com"};');await pos.click('[data-a=cfg]');await pos.waitForTimeout(200);
await pos.fill('#wsE','o@x.in');await pos.fill('#wsP','pw');await pos.click('#wsLogin .p');await pos.waitForTimeout(800);
const db=()=>pos.evaluate(()=>JSON.parse(localStorage.FDB_shopproj||'{}')),put=f=>pos.evaluate(f=>{const a=JSON.parse(localStorage.FDB_shopproj||'{}');new Function('a',f)(a);localStorage.FDB_shopproj=JSON.stringify(a)},f.toString().replace(/^a=>/,''));
const SL=[{id:'m',n:'Morning',s:'09:00',e:'11:00'},{id:'e',n:'Evening',s:'17:00',e:'19:00'},{id:'x',n:'Early',s:'00:00',e:'00:01',on:false}];
await pos.evaluate(SL=>{const a=JSON.parse(localStorage.FDB_shopproj||'{}');const l=a['shop/live']=a['shop/live']||{};l.items=Object.assign(l.items||{},{'KIWI::KV-GOLD':{f:'KIWI',s:'KV-GOLD',u:'Kg',p:320,on:true}});l.settings=Object.assign(l.settings||{},{name:'Alpna',fee:0,open:true,dl:{pin:{lat:22.30,lng:70.80},slots:SL,ahead:2,cut:30}});localStorage.FDB_shopproj=JSON.stringify(a)},SL);await pos.waitForTimeout(600);
/* shop settings: the delivery cards are there */
await pos.click('[data-t=set]');await pos.click('[data-a=setv][data-v=shop]');await pos.waitForTimeout(300);const st=await pos.textContent('#ws');assert(st.includes('Delivery slots')&&st.includes('Shop pin')&&st.includes('Drivers'),'delivery settings cards');
await pos.fill('#dlDn','Ramesh');await pos.fill('#dlDp','98250 11111');await pos.click('[data-a=dldadd]');await pos.waitForTimeout(400);assert.deepEqual((await db())['private/config'].drivers,[{n:'Ramesh',p:'9825011111'}],'driver saved, private');
/* customer: first delivery order with a slot and a new pin */
const sh=await c.newPage();await sh.goto('http://t.local/shop');await sh.waitForTimeout(900);
await sh.fill('#gi','98765 43210');await sh.click('#gf .cta');await sh.waitForTimeout(250);await sh.fill('#gi','482913');await sh.waitForTimeout(500);await sh.fill('#gi','Riya');await sh.click('#gf .cta');await sh.waitForTimeout(500);
const crate=async()=>{await sh.click('.bar >> text=Shop').catch(()=>{});await sh.waitForTimeout(300);await sh.click('article .hit');await sh.waitForTimeout(600);await sh.click('.full .cta');await sh.waitForTimeout(700);await sh.goBack();await sh.waitForTimeout(400);await sh.click('#basket');await sh.waitForTimeout(400);await sh.click('#next');await sh.waitForTimeout(700)};
const send=async()=>{await sh.focus('#order');await sh.keyboard.press('Enter');await sh.waitForTimeout(1300)};
await crate();await sh.click('.days button >> text=Tmrw');await sh.waitForTimeout(200);
assert.deepEqual(await sh.$$eval('.slots button',x=>x.map(y=>y.textContent)),['Morning 9–11','Evening 5–7'],'slots shown (turned-off slot hidden)');assert.equal(await sh.$$eval('.slots [aria-pressed=true]',x=>x.length),1,'a slot is picked already');await sh.click('.slots button >> text=Morning');
await sh.fill('#fa','12 Shanti Flats, Station Road');await sh.fill('#fl','Opposite the temple');await sh.waitForSelector('.map.ok');
await send();assert((await sh.textContent('#err')).includes('pin'),'delivery needs a pin when the map works');
await sh.click('#pin');await sh.waitForTimeout(600);assert((await sh.textContent('.pinb')).includes('km from the shop'),'distance from the shop');await send();
let d=await db();const o1=Object.entries(d).filter(([k,v])=>k.startsWith('orders/')&&v.phone==='9876543210').map(x=>x[1]);assert.equal(o1.length,1,'order sent');
assert.equal(o1[0].sid,'m');assert.equal(o1[0].slot,'Morning 9–11');assert.equal(o1[0].date,iso(1));assert.equal(o1[0].lm,'Opposite the temple');assert.deepEqual(o1[0].pin,{lat:22.31,lng:70.81});assert(o1[0].address.includes('near Opposite the temple'));
await sh.waitForTimeout(900);d=await db();assert.equal(d['customers/9876543210'].addr.length,1,'address saved');assert.equal(d['customers/9876543210'].addr[0].lat,22.31,'with its pin');console.log('first delivery order ok');
assert((await sh.textContent('.ord')).includes('Morning 9–11'),'order screen shows the slot');
/* second order: the saved address and pin are already picked, no typing */
await crate();await sh.click('.days button >> text=Tmrw');assert(!await sh.$('#fa'),'no address to type');const to=await sh.textContent('.to');assert(to.includes('Shanti Flats')&&to.includes('Pin on the map'),'saved address picked');await send();
d=await db();const os=Object.values(d).filter(v=>v&&v.phone==='9876543210'&&v.items);assert.equal(os.length,2);assert.deepEqual(os[1].pin,os[0].pin);assert.equal(os[1].address,os[0].address);console.log('reorder reuses the address ok');
/* pickup: no slot, no address */
await crate();await sh.click('text=Pick up at shop');await sh.waitForTimeout(200);assert(!await sh.$('.slots')&&!await sh.$('#fa'),'pickup asks for no slot or address');await send();d=await db();const pk=Object.values(d).filter(v=>v&&v.phone==='9876543210'&&v.mode==='pickup')[0];assert(pk&&pk.slot===''&&pk.address===''&&!pk.pin,'pickup order');console.log('pickup ok');
/* owner accepts the two delivery orders */
await pos.click('[data-t=orders]');await pos.waitForTimeout(500);for(let i=0;i<3;i++){const a=await pos.$('[data-a=accept]');if(!a)break;await a.click();await pos.waitForTimeout(900)}
assert((await pos.textContent('#ws')).includes('Deliveries by slot'),'orders grouped by slot');assert((await pos.textContent('#ws')).includes('Tomorrow · Morning 9–11'));
const PO=await pos.evaluate(()=>window.__AE_POS.get('shopOrders').filter(o=>String(o.id).startsWith('web-')).map(o=>o.notes));assert(PO.some(n=>/SLOT Morning 9–11/.test(n)&&/PIN https:\/\/maps\.google\.com/.test(n)),'POS order carries the slot and pin');
/* more stops, straight into the cloud: nearest first, the farthest last */
const addO=(id,name,lat,lng,ex)=>pos.evaluate(([id,name,lat,lng,ex,D])=>{const a=JSON.parse(localStorage.FDB_shopproj);a['orders/'+id]=Object.assign({uid:'x',no:'A-'+id,name,phone:'90000'+String(Math.abs(id.split('').reduce((h,c)=>h*31+c.charCodeAt(0),7))%100000).padStart(5,'0'),mode:'delivery',address:name+' house, Ring Road',date:D,sid:'m',slot:'Morning 9–11',note:'',fee:0,total:200,status:'ACCEPTED',createdAtMs:Date.now(),items:[{k:'KIWI::KV-GOLD',label:'Kiwi',q:1,u:'Kg',r:200}],pin:{lat,lng}},ex||{});localStorage.FDB_shopproj=JSON.stringify(a)},[id,name,lat,lng,ex,iso(1)]);
await addO('NEAR','Nina',22.302,70.801);await addO('FAR','Farid',22.40,70.90);await pos.waitForTimeout(500);
await pos.click('[data-t=dl]');await pos.waitForTimeout(600);const names=()=>pos.$$eval('.dls .dnm',x=>x.map(y=>y.textContent));
assert.deepEqual(await names(),['Nina','Riya','Riya','Farid'],'route: nearest first, farthest last');
await addO('MID','Meera',22.35,70.85);await pos.waitForTimeout(900);assert.deepEqual(await names(),['Nina','Riya','Riya','Meera','Farid'],'a new accepted order joins live');
await put(a=>{a['orders/NEAR'].status='CANCELLED'});await pos.waitForTimeout(900);assert.deepEqual(await names(),['Riya','Riya','Meera','Farid'],'a cancelled order drops off');
const hd=await pos.textContent('.dlc~.c');assert(hd.includes('Stops to go')&&hd.includes('4')&&hd.includes('Cash to collect')&&hd.includes('Delivered')&&hd.includes('0 of 4'),'slot totals');
/* move a stop: it keeps its place */
await pos.click('.dls >> nth=3 >> [data-a=dlmv][data-d="-1"]');await pos.waitForTimeout(300);assert.deepEqual(await names(),['Riya','Riya','Farid','Meera'],'moved stop');await pos.evaluate(()=>localStorage.removeItem('alpna_dlfix'));await pos.click('[data-a=dlk][aria-pressed=true]');await pos.waitForTimeout(200);
/* send to the driver */
const msg=async()=>decodeURIComponent((await pos.getAttribute('a[data-a=dlsent]','href')).split('text=')[1]);let m=await msg();
assert((await pos.getAttribute('a[data-a=dlsent]','href')).startsWith('https://wa.me/919825011111'),'to the driver');
assert(m.includes('Tomorrow · Morning 9–11')&&m.includes('4 stops')&&m.includes('cash to collect ₹1,040'),'header: '+m.split('\n').slice(0,2).join(' | '));
assert(m.indexOf('1) Riya')<m.indexOf('3) Meera')&&m.indexOf('3) Meera')<m.indexOf('4) Farid'),'stops in route order');assert(m.includes('Collect ₹320')&&m.includes('📍 https://maps.google.com/?q=22.31,70.81'),'amount and pin link');
assert(m.includes('▶ Start route: https://www.google.com/maps/dir/?api=1&origin=22.3,70.8&destination=22.4,70.9&waypoints=')&&!m.includes('Part 2'),'one route link');assert(m.trim().endsWith('Reply with stop numbers delivered and cash, e.g. 1,2,4 done cash 650'),'reply line');
assert(!m.includes('Nina')&&!m.includes('cost'),'no other customers, no costs');
await pos.click('a[data-a=dlsent]');await pos.waitForTimeout(900);d=await db();assert(d['private/dlsent'][iso(1)+'|m'].ids.length===4,'what was sent is kept');assert((await pos.textContent('#ws')).includes('Sent'));
await addO('NEW1','Neel',22.33,70.82);await put(a=>{a['orders/FAR'].status='CANCELLED'});await pos.waitForTimeout(1000);
assert((await pos.textContent('#ws')).includes('Updated: 1 new, 1 removed'),'changes after sending');const u=await msg();
assert(u.startsWith('🛵 Update')&&u.includes('1 new stop')&&u.includes('Neel')&&u.includes('Removed: Farid')&&!u.includes('Collect ₹320')&&u.includes('▶ Start route'),'update lists only the changes: '+u);console.log('driver list ok');
for(let i=0;i<8;i++)await addO('P'+i,'Pat'+i,22.31+i/200,70.82+i/300);await pos.waitForTimeout(900);m=await msg();assert(m.includes('Part 1')&&m.includes('Part 2'),'more than 10 stops: two route links');
await pos.evaluate(()=>{const a=JSON.parse(localStorage.FDB_shopproj);for(let i=0;i<8;i++)a['orders/P'+i].status='CANCELLED';localStorage.FDB_shopproj=JSON.stringify(a)});await pos.waitForTimeout(900);
/* delivered with cash: billed at the POS so it counts in today's takings and every total */
const nb=(await pos.evaluate(()=>window.__AE_POS.get('syncedBills').length));const card=n=>pos.locator('.dls',{hasText:n}).first();
await card('Riya').locator('[data-a=dlok]').click();await pos.waitForTimeout(150);assert.equal(await card('Riya').locator('[data-a=dlok]').textContent(),'Tap again to confirm');await card('Riya').locator('[data-a=dlok]').click();await pos.waitForTimeout(150);
await pos.fill('#dlNote','Left with the guard');await pos.click('[data-a=dlpay][data-m=cash]');await pos.waitForTimeout(1500);
const bl=await pos.evaluate(()=>window.__AE_POS.get('syncedBills'));assert.equal(bl.length,nb+1,'delivery billed at the POS');assert.equal(bl[0].totalAmount,320);assert.equal(bl[0].paymentMode||bl[0].mode||'CASH','CASH');
d=await db();const dv=Object.values(d).filter(v=>v&&v.dv&&v.phone==='9876543210');assert.equal(dv.length,1);assert.equal(dv[0].dv.m,'cash');assert.equal(dv[0].dv.a,320);assert.equal(dv[0].dv.n,'Left with the guard');assert.equal(dv[0].status,'DONE');
assert((await pos.textContent('#ws')).includes('1 of 4')&&(await pos.textContent('#ws')).includes('✅ Riya'),'moves to Done');
await sh.bringToFront();await sh.click('.bar >> text=You').catch(()=>{});await sh.waitForTimeout(1200);assert((await sh.$$eval('.ord .trk',x=>x.map(y=>y.textContent))).some(t=>t.includes('Delivered')),'customer sees Delivered');console.log('delivered ok');
/* could not deliver: kept for the next slot */
await card('Meera').locator('[data-a=dlx]').click();await pos.waitForTimeout(150);await pos.click('[data-a=dlrs][data-v="Not home"]');await pos.click('[data-a=dlnext]');await pos.waitForTimeout(900);d=await db();
assert.equal(d['orders/MID'].sid,'e');assert.equal(d['orders/MID'].slot,'Evening 5–7');assert.equal(d['orders/MID'].dx.r,'Not home');assert.equal(d['orders/MID'].dx.from,'Morning 9–11');console.log('could not deliver ok');
/* today: a late stop in red, the day summary and cash to hand over */
await addO('T1','Tara',22.32,70.83,{date:iso(0),sid:'x',slot:'Early 12–12:01',total:150});await pos.waitForTimeout(900);await pos.click('[data-a=dlk][data-v=today]');await pos.waitForTimeout(300);
assert(await pos.$('.dls.late'),'late stop in red');assert((await pos.textContent('nav.bn')).match(/Delivery\s*1/),'badge on the Delivery tab');
await card('Tara').locator('[data-a=dlok]').click();await card('Tara').locator('[data-a=dlok]').click();await pos.click('[data-a=dlpay][data-m=cash]');await pos.waitForTimeout(900);
const day=await pos.textContent('#ws');assert(day.includes('Today\'s deliveries')&&day.includes('Driver hands over')&&day.includes('₹150'),'day summary');await pos.click('[data-a=dlho]');await pos.waitForTimeout(500);assert((await pos.textContent('#ws')).includes('Handed over ✓'));
await pos.click('[data-a=dlundo]');await pos.waitForTimeout(800);d=await db();assert.equal(d['orders/T1'].dv,null,'undo');console.log('today ok');
/* the owner fixes a pin on the customer's page (writes back to the customer) */
await pos.evaluate(()=>{});await pos.click('[data-t=cust]');await pos.waitForTimeout(1500);await pos.fill('#wscq','Riya').catch(()=>{});await pos.waitForTimeout(400);await pos.click('[data-a=who][data-v="9876543210"]');await pos.waitForTimeout(500);
assert((await pos.textContent('#ws')).includes('Delivery addresses')&&await pos.$('#ws a[href^="https://maps.google.com/?q=22.31,70.81"]'),'saved address with Open in Maps');
await pos.click('[data-a=dled]');await pos.waitForTimeout(500);await pos.fill('#dlEl','Behind the school');await pos.click('[data-a=dlfix]');await pos.waitForTimeout(700);d=await db();assert.equal(d['customers/9876543210'].addr[0].lm,'Behind the school','owner fixed the address');assert.equal(d['customers/9876543210'].addr[0].lat,22.31,'pin kept');console.log('fix address ok');
/* slots that started, are past their cut-off or are full are hidden */
const h=new Date().getHours();if(h>=2&&h<=20){const hm=m=>{const d=new Date(Date.now()+m*6e4);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
  await pos.evaluate(([S,D])=>{const a=JSON.parse(localStorage.FDB_shopproj);a['shop/live'].settings.dl.slots=S;a['shop/live'].dlc={[D+'|f']:1};localStorage.FDB_shopproj=JSON.stringify(a)},[[{id:'p',n:'Past',s:hm(-60),e:hm(-1)},{id:'c',n:'Cut',s:hm(15),e:hm(70)},{id:'f',n:'Full',s:hm(120),e:hm(180),max:1}],iso(0)]);await sh.bringToFront();await sh.waitForTimeout(800);
  await crate();await sh.click('text=Home delivery');await sh.click('.days button >> text=Today').catch(()=>{});await sh.waitForTimeout(200);const td=await sh.$$eval('.days button',x=>x.map(y=>y.textContent));assert(!td.some(t=>t.startsWith('Today')),'today has no free slot: '+td);
  await sh.click('.days button >> text=Tmrw');assert.deepEqual((await sh.$$eval('.slots button',x=>x.map(y=>y.textContent.split(' ')[0]))).sort(),['Cut','Full','Past'],'tomorrow: all slots');console.log('past, cut-off and full slots hidden ok')}else console.log('slot hiding: skipped at this hour');
/* the map cannot load: typed address + Use my location, the order still goes */
const c2=await mk(false),s2=await c2.newPage(),live=(await db())['shop/live'];await s2.goto('http://t.local/shop');await s2.evaluate(l=>{localStorage.FDB_shopproj=JSON.stringify({'shop/live':l})},live);await s2.reload();await s2.waitForTimeout(900);await s2.fill('#gi','91234 56780');await s2.click('#gf .cta');await s2.waitForTimeout(250);await s2.fill('#gi','582914');await s2.waitForTimeout(500);await s2.fill('#gi','Om');await s2.click('#gf .cta');await s2.waitForTimeout(500);
await s2.click('article .hit');await s2.waitForTimeout(600);await s2.click('.full .cta');await s2.waitForTimeout(700);await s2.goBack();await s2.waitForTimeout(400);await s2.click('#basket');await s2.waitForTimeout(400);await s2.click('#next');await s2.waitForTimeout(700);
await s2.fill('#fa','7 Lake View, Kalawad Road');await s2.waitForSelector('.map.fail',{timeout:20000});assert((await s2.textContent('.map')).includes('could not load'));await s2.focus('#order');await s2.keyboard.press('Enter');await s2.waitForTimeout(1300);
const o2=await s2.evaluate(()=>Object.values(JSON.parse(localStorage.FDB_shopproj)).filter(v=>v&&v.phone==='9123456780'&&v.items));assert.equal(o2.length,1,'order without a map');assert(!o2[0].pin&&o2[0].address.includes('Lake View'));console.log('map fallback ok');
assert.deepEqual(errs,[],'page errors');console.log('DELIVERY OK');await b.close()})().catch(e=>{console.error(e);process.exit(1)});
