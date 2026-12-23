/* click through every screen of the three linked apps at phone size; report any crash or console error */
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();
for(const vp of [{width:360,height:740},{width:1280,height:800}]){
const p=await b.newPage({viewport:vp});const errs=[];p.on('pageerror',e=>errs.push('PAGE '+e.message));
p.on('console',m=>{if(m.type()==='error'&&!/ERR_|net::|Failed to load resource|favicon/.test(m.text()))errs.push('CON '+m.text().slice(0,160))});
await p.route('**/*',r=>{const u=new URL(r.request().url());if(/jspdf\.umd/.test(u.pathname))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync('node_modules/jspdf/dist/jspdf.umd.min.js')});if(/autotable/.test(u.pathname))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync('node_modules/jspdf-autotable/dist/jspdf.plugin.autotable.min.js')});if(u.host!=='d.local')return r.abort();const f='previews/all'+(u.pathname==='/'?'/index.html':u.pathname);return fs.existsSync(f)?r.fulfill({contentType:'text/html',body:fs.readFileSync(f,'utf8')}):r.fulfill({status:404,body:''})});
await p.goto('http://d.local/');await p.waitForTimeout(5000);
const of=p.frame({url:/owner\.html/}),pf=p.frame({url:/pos\.html/}),sf=p.frame({url:/shop\.html/});let n=0;
const clickAll=async(f,sel,label,deep)=>{const c=await f.locator(sel).count();for(let i=0;i<c;i++){const el=f.locator(sel).nth(i);if(!await el.isVisible().catch(()=>false))continue;const before=errs.length;await el.click({timeout:2000}).catch(()=>{});n++;await f.waitForTimeout(250);if(errs.length>before)errs.push('  ^ after '+label+' #'+i+' '+((await el.textContent().catch(()=>''))||'').slice(0,40));if(deep)await deep()}};
const sub=async()=>{for(const s of ['[data-a=insrc]','[data-a=fcall]','[data-a=dlk]','[data-a=dlgo]','[data-a=slv]','[data-a=wsm]','[data-a=inopen]','[data-a=bills]','[data-a=slmore]','[data-a=setv]','[data-a=pf]','[data-a=pmore]','[data-a=tsz]','[data-a=home]'])await clickAll(of,s,s);
 /* Add new fruit: type, check, picture chooser, cancel */
 for(const s of ['[data-a=af]','[data-a=afq]','[data-a=afread]','[data-a=afpick]','[data-a=afpkx]','[data-a=afsa]','[data-a=afx]']){const el=of.locator(s).first();if(await el.isVisible().catch(()=>false)){const before=errs.length;await el.click({timeout:2000}).catch(()=>{});n++;await of.waitForTimeout(300);if(errs.length>before)errs.push('  ^ after '+s)}}
 for(const s of ['[data-a=who]','[data-a=lead]','[data-a=wsone]']){if(await of.locator(s).first().isVisible().catch(()=>false)){await of.locator(s).first().click().catch(()=>{});n++;await of.waitForTimeout(400);for(const bk of ['[data-a=back]','[data-a=lback]','[data-a=wsback]'])if(await of.locator(bk).first().isVisible().catch(()=>false)){await of.locator(bk).first().click().catch(()=>{});break}}}};
const show=async n=>{if(await p.locator(n).isVisible().catch(()=>false)){await p.click(n);await p.waitForTimeout(400)}};
await show('#n2');await clickAll(of,'[data-a=tab]','owner tab',sub);
await show('#n3');await clickAll(pf,'[data-tab]','pos tab');
await show('#n1');await clickAll(sf,'nav button, .tabs button, footer button','shop nav');
console.log(vp.width+'px: clicked',n,'errors',errs.length);errs.slice(0,20).forEach(e=>console.log(' ',e));await p.close()}
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
