// PDFs on the POS: no internet (jsPDF from pos/vendor), a POS not linked to the shop,
// iPhone gets the PDF alone (WhatsApp there drops a file sent with a message), Android gets PDF + message.
const {chromium,devices}=require('playwright');const assert=require('assert');const path=require('path');
const url='file://'+path.resolve(__dirname,'../pos/index.html');
(async()=>{const b=await chromium.launch();
 for(const dev of ['iPhone 13','Pixel 7']){const c=await b.newContext({...devices[dev]});
  await c.route('**/*',r=>/^https?:/.test(r.request().url())?r.abort():r.continue());
  await c.addInitScript(()=>{navigator.canShare=()=>true;navigator.share=async a=>{const f=a.files[0];window.__s={name:f.name,type:f.type,head:await f.slice(0,5).text(),size:f.size,text:a.text||null}}});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));await p.goto(url);
  await p.waitForFunction(()=>window.jspdf&&window.jspdf.jsPDF&&window.jspdf.jsPDF.API.autoTable,null,{timeout:8000});
  const s=await p.evaluate(async()=>{const P=window.__AE_POS;P.set('syncedBills',[{id:'b1',rcptNo:'A-7',date:'2026-12-15',time:'10:30',items:[{fruit:'APPLE',subColumn:'Shimla',quantity:2,unit:'kg',rate:120,amount:240}],totalAmount:240,paymentMode:'CASH',customerName:'Ravi Shah',customerPhone:'9000011122'}]);P.set('selectedHistoricalBillId','b1');
   if(!document.getElementById('copySelectedReceiptBtn')){const x=document.createElement('button');x.id='copySelectedReceiptBtn';document.body.appendChild(x)}
   for(let i=0;i<40&&!document.getElementById('awBillPdf');i++)await new Promise(r=>setTimeout(r,100));document.getElementById('awBillPdf').click();
   for(let i=0;i<40&&!window.__s;i++)await new Promise(r=>setTimeout(r,100));return window.__s});
  assert(s,dev+': shared');assert.equal(s.type,'application/pdf');assert.equal(s.head,'%PDF-');assert(s.size>2000,'real PDF');
  if(dev.startsWith('iPhone'))assert.equal(s.text,null,'iPhone: PDF alone');else assert(/Ravi/.test(s.text)&&/240/.test(s.text),'Android: PDF + message');
  assert.deepEqual(errs,[],dev+' page errors');console.log(dev,'bill PDF ok',s.name,s.size+' bytes');await c.close()}
 // the app's own copy missing too (served empty, or 404): no crash, just a message
 for(const st of [200,404]){const c=await b.newContext();await c.route('**/*',r=>{const u=r.request().url();if(/^https?:/.test(u))return r.abort();if(/vendor\//.test(u))return r.fulfill({status:st,body:''});return r.continue()});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));await p.goto(url);await p.waitForTimeout(2500);
  assert.deepEqual(errs,[],'no crash when vendor answers '+st);console.log('vendor missing ('+st+') ok');await c.close()}
 await b.close();console.log('PDF OK')})().catch(e=>{console.error(e);process.exit(1)});
