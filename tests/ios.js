// iPhone web apps (docs/, written by tools/site.py): each opens from the Home Screen with its own name and icon,
// Safari shows a one-time "Add to Home Screen" tip, the Home Screen app does not, and the payment bar keeps room for the home bar.
const {chromium,devices}=require('playwright');const assert=require('assert');const path=require('path');const fs=require('fs');
const S=f=>'file://'+path.resolve(__dirname,'../docs',f);
(async()=>{const b=await chromium.launch();
 for(const [f,title,who] of [['pos/index.html','Alpna POS','the POS'],['owner/index.html','Alpna Owner','the owner app']]){
  const h=fs.readFileSync(path.resolve(__dirname,'../docs',f),'utf8');
  assert(h.includes('<meta name="apple-mobile-web-app-title" content="'+title+'">'),f+' name');assert(h.includes('href="apple-touch-icon.png"'),f+' icon');
  assert(h.includes('status-bar-style" content="default"')&&h.includes('viewport-fit=cover'),f+' status bar');
  for(const x of ['apple-touch-icon.png','manifest.webmanifest','vendor/jspdf.umd.min.js'])assert(fs.existsSync(path.resolve(__dirname,'../docs',path.dirname(f),x)),f+' '+x);
  for(const home of [false,true]){const c=await b.newContext({...devices['iPhone 13']});await c.route('**/*',r=>/^https?:/.test(r.request().url())?r.abort():r.continue());
   if(home)await c.addInitScript(()=>{Object.defineProperty(navigator,'standalone',{get:()=>true})});
   const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));await p.goto(S(f));await p.waitForFunction(()=>document.documentElement.classList.contains('ios'),null,{timeout:8000});
   assert.equal(await p.title(),title);
   const cf=await p.evaluate(()=>[JSON.parse(localStorage.fruit_pos_firebase_cfg_v5||'{}').projectId,JSON.parse(localStorage.alpna_webshop_cfg||'{}').projectId,window.__AE_POS.get('readFirebaseCfg')().projectId]);assert.deepEqual(cf,['billing-89af2','alpnapos','billing-89af2'],'clouds filled in: '+cf);
   if(home){assert(await p.evaluate(()=>document.documentElement.classList.contains('iosapp')),'Home Screen app');assert.equal(await p.$('#awA2'),null,'no tip in the Home Screen app')}
   else{await p.waitForSelector('#awA2');const t=await p.textContent('#awA2');assert(t.includes('Put '+who+' on your Home Screen')&&t.includes('Add to Home Screen'),t);
    await p.click('#awA2 button');assert.equal(await p.$('#awA2'),null);await p.reload();await p.waitForTimeout(1500);assert.equal(await p.$('#awA2'),null,'closed tip stays closed')}
   if(f.startsWith('pos'))assert(await p.evaluate(()=>getComputedStyle(document.getElementById('posBottomActionBar')).paddingBottom.length>0));
   assert.deepEqual(errs,[],f+' page errors');console.log(title,home?'from the Home Screen':'in Safari','ok');await c.close()}}
 // Android phone: no iPhone tip
 {const c=await b.newContext({...devices['Pixel 7']});await c.route('**/*',r=>/^https?:/.test(r.request().url())?r.abort():r.continue());const p=await c.newPage();await p.goto(S('pos/index.html'));await p.waitForTimeout(2000);
  assert.equal(await p.$('#awA2'),null,'no iPhone tip on Android');console.log('Android no tip ok');await c.close()}
 // customer app
 const m=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../docs/manifest.webmanifest'),'utf8'));assert.equal(m.display,'standalone');
 {const c=await b.newContext({...devices['iPhone 13']});await c.route('**/*',r=>/^https?:/.test(r.request().url())?r.abort():r.continue());const p=await c.newPage();await p.goto(S('index.html'));
  await p.waitForSelector('.a2hs',{timeout:8000});console.log('customer app tip ok');await c.close()}
 await b.close();console.log('IOS OK')})().catch(e=>{console.error(e);process.exit(1)});
