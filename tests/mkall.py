"""Builds previews/all/: three separate apps side by side: the customer app, the REAL POS (counter) and the
owner app (the same engine with only the backend showing), joined by a simulated shop and billing database. Sample data only; nothing connects to a real Firebase project.
Run after `npm run build` and `npm run previews`: python3 tests/mkall.py"""
import os,re
os.makedirs('previews/all',exist_ok=True)
def rp(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:80]);return s.replace(a,b)
# the shop side and the relaying fake database come from the linked demo
shop=open('previews/demo/shop.html').read()
open('previews/all/shop.html','w').write(shop)
fk=shop[shop.index('<body><script>')+14:shop.index(";parent.postMessage({hello:1},'*');</script>")]
# sample shop data (orders, customers, wholesale, prices) from the backend preview script
pv=open('previews/control.html').read()
# the sample data script of the backend preview (its second inline script), up to the database line
scripts=[m for m in re.finditer(r'<script>([\s\S]*?)</script>',pv)]
data=scripts[1].group(1)
data=data[:data.index("window.__M={shop:db,bill:{}};")]
# the POS and the owner app share the billing database too: relay every project between them
fk2=fk.replace("if(pid==='shop')parent.postMessage({ds:clone(d)},'*')","parent.postMessage({ds:clone(d),pid:pid},'*')").replace("const a=Object.assign({},M.shop);for(const k in e.data.ds){if(e.data.ds[k]===null)delete a[k];else a[k]=e.data.ds[k]}M.shop=a","const pid=e.data.pid||'shop',a=Object.assign({},M[pid]);for(const k in e.data.ds){if(e.data.ds[k]===null)delete a[k];else a[k]=e.data.ds[k]}M[pid]=a")
assert fk2.count('pid:pid')==1 and fk2.count("e.data.pid||'shop'")==1
data+="""Object.keys(live.items).forEach(function(k){delete live.items[k].a});live.settings.note='Demo: sample data, no real orders.';
window.__M.shop=db;window.__M.bill={};parent.postMessage({ds:JSON.parse(JSON.stringify(Object.keys(db).filter(function(k){return/^(shop|pins)\\//.test(k)}).reduce(function(o,k){o[k]=db[k];return o},{})))},'*');
})();
"""
pos=open('pos/index.html').read()
for u in ('firebase-app-compat','firebase-auth-compat','firebase-firestore-compat'):
    pos=rp(pos,'    <script src="https://www.gstatic.com/firebasejs/10.12.5/'+u+'.js"></script>\n','')
boot="""<script>
/* demo: storage that works even where the page may not keep any */
(function(){var ok=true;try{localStorage.setItem('__t','1');localStorage.removeItem('__t')}catch(e){ok=false}if(!ok){var m={};var st={getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}},key:function(i){return Object.keys(m)[i]||null}};Object.defineProperty(st,'length',{get:function(){return Object.keys(m).length}});try{Object.defineProperty(window,'localStorage',{value:st,configurable:true})}catch(e){}}
localStorage.setItem('fruit_pos_firebase_cfg_v5',JSON.stringify({apiKey:'demo',projectId:'demobilling'}));localStorage.setItem('alpna_webshop_cfg',JSON.stringify({apiKey:'demo',projectId:'shop',authDomain:'shop.firebaseapp.com'}))})();
</script><script>"""+fk2+"""</script><script>"""+data+"""</script>"""
pos=rp(pos,'<head>\n','<head>\n'+boot+'\n')
after="""<script>
/* demo: admin is unlocked, the shop login is signed in, and the POS has some stock */
(function go(n){var P=window.__AE_POS,ap=window.firebase&&firebase.apps.filter(function(a){return a.name==='webshop'})[0];if(!P||!ap){if(n<200)setTimeout(function(){go(n+1)},100);return}
  try{localStorage.setItem('alpna_lock','0');P.set('adminUnlocked',true)}catch(e){}ap.auth().signInWithEmailAndPassword(window.ALPNA_APP==='owner'?'owner@demo':'counter@demo','pw');
  var up=P.get('adminUpdateSubColumnStock'),S={'KIWI::KV-GREEN':12,'KIWI::KV-GOLD':6,'ANAR::ANAR':20,'APPLE::IMP APPLE(RG)':15,'DRAGON::DG-RED':8,'GRAPES::GP-GREEN':10,'ORANGE::ORANGE':25,'BLUE BERRY::BLUEBERRY':4,'STRAWBERRY::ST-PLATE':9};
  if(up)Object.keys(S).forEach(function(k){var a=k.split('::');try{up(a[0],a[1],'Kg',String(S[k]),true)}catch(e){}});try{P.get('refreshAllViews')()}catch(e){}})(0);
</script>"""
pos=rp(pos,'\n</body>',after+'\n</body>')
open('previews/all/pos.html','w').write(pos)
own=rp(pos,'<head>\n','<head>\n<script>window.ALPNA_APP=\'owner\'</script>\n')
open('previews/all/owner.html','w').write(own)
idx=open('previews/demo/index.html').read()
idx=rp(idx,'<title>Alpna Shop and Backend, Linked</title>','<title>Alpna: customer app + POS + owner app</title>')
idx=re.sub(r'<meta name="claude:search" content="[^"]*">','<meta name="claude:search" content="A working demo of the three Alpna fruit shop apps, separate but connected on sample data: the customer app, the billing POS at the counter and the owner app. Order as a customer, accept it in the owner app, then pack and bill it at the POS.">',idx)
idx=rp(idx,'<button id="n2" aria-pressed="false">Your backend<b id="bd" hidden></b></button>','<button id="n3" aria-pressed="false">POS</button><button id="n2" aria-pressed="false">Owner app<b id="bd" hidden></b></button>')
idx=rp(idx,'<iframe id="b" class="off" title="Your backend" src="backend.html"></iframe>','<iframe id="p" class="off" title="POS at the counter" src="pos.html"></iframe><iframe id="b" class="off" title="Owner app" src="owner.html"></iframe>')
idx=rp(idx,'#s{flex:0 0 400px;width:400px}#b{flex:1;width:auto}','#s{flex:0 0 380px;width:380px}#p{flex:1;width:auto}#b{flex:0 0 420px;width:420px}')
idx=rp(idx,"const $=i=>document.getElementById(i),S=$('s'),B=$('b');","const $=i=>document.getElementById(i),S=$('s'),B=$('b'),Q=$('p');")
idx=rp(idx,"const show=x=>{S.classList.toggle('off',x);B.classList.toggle('off',!x);$('n1').setAttribute('aria-pressed',!x);$('n2').setAttribute('aria-pressed',x);if(x){n=0;$('bd').hidden=true}};$('n1').onclick=()=>show(false);$('n2').onclick=()=>show(true);",
 "const show=x=>{[['n1',S],['n3',Q],['n2',B]].forEach(([b,f])=>{f.classList.toggle('off',b!==x);$(b).setAttribute('aria-pressed',b===x)});if(x==='n2'){n=0;$('bd').hidden=true}};$('n1').onclick=()=>show('n1');$('n2').onclick=()=>show('n2');$('n3').onclick=()=>show('n3');")
idx=rp(idx,"say('1. Sign in with any number and PIN, then send an order.')","say('1. Customer app: sign in with any number and PIN, then send an order.')")
idx=rp(idx,"NEW:'2. The order has reached your backend. Open it and tap Accept order.'","NEW:'2. Owner app: the order is under Orders. Tap Accept order.'")
idx=rp(idx,"ACCEPTED:'3. Accepted. The customer now sees Confirmed. Packing takes a few seconds in this demo.'","ACCEPTED:'3. Accepted: it is now in the POS under Today\\'s. Mark it ready for Dispatch there, then check it out. The customer sees each step.'")
idx=rp(idx,"READY:'4. Packed. The customer now sees Ready.'","READY:'4. In Dispatch: the customer sees Ready. Check it out in the POS to bill it.'")
idx=rp(idx,"DONE:'5. Completed. It now counts in Insights and in the customer history.'","DONE:'5. Billed at the POS: a real bill, stock went down, the owner app counts it and the customer sees Completed.'")
# relay: customer app <-> both; POS <-> owner app share everything
idx=rp(idx,"B.contentWindow.postMessage({ds:d.ds},'*')}","B.contentWindow.postMessage({ds:d.ds},'*');Q.contentWindow.postMessage({ds:d.ds},'*')}")
idx=rp(idx,"else if(e.source===B.contentWindow&&d.ds){","else if((e.source===B.contentWindow||e.source===Q.contentWindow)&&d.ds){const O=e.source===B.contentWindow?Q:B;O.contentWindow.postMessage({ds:d.ds,pid:d.pid},'*');if(d.pid&&d.pid!=='shop')return;")
open('previews/all/index.html','w').write(idx)
print('previews/all written', len(pos))
# the POS's own copy of the PDF maker (used when cdnjs cannot be reached)
import shutil
shutil.copytree('pos/vendor', 'previews/all/vendor', dirs_exist_ok=True)
