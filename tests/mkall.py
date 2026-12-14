"""Builds previews/all/: the customer app and the REAL POS (billing + the 🛍️ Shop backend) side by side,
joined by a simulated shop database. Sample data only; nothing connects to a real Firebase project.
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
</script><script>"""+fk+"""</script><script>"""+data+"""</script>"""
pos=rp(pos,'<head>\n','<head>\n'+boot+'\n')
after="""<script>
/* demo: this phone is the owner's, the shop backend is signed in, and the POS has some stock */
(function go(n){var P=window.__AE_POS,ap=window.firebase&&firebase.apps.filter(function(a){return a.name==='webshop'})[0];if(!P||!ap){if(n<200)setTimeout(function(){go(n+1)},100);return}
  try{P.set('adminUnlocked',true)}catch(e){}ap.auth().signInWithEmailAndPassword('owner@demo','pw');
  var up=P.get('adminUpdateSubColumnStock'),S={'KIWI::KV-GREEN':12,'KIWI::KV-GOLD':6,'ANAR::ANAR':20,'APPLE::IMP APPLE(RG)':15,'DRAGON::DG-RED':8,'GRAPES::GP-GREEN':10,'ORANGE::ORANGE':25,'BLUE BERRY::BLUEBERRY':4,'STRAWBERRY::ST-PLATE':9};
  if(up)Object.keys(S).forEach(function(k){var a=k.split('::');try{up(a[0],a[1],'Kg',String(S[k]),true)}catch(e){}});try{P.get('refreshAllViews')()}catch(e){}})(0);
</script>"""
pos=rp(pos,'\n</body>',after+'\n</body>')
open('previews/all/pos.html','w').write(pos)
idx=open('previews/demo/index.html').read()
idx=rp(idx,'<title>Alpna Shop and Backend, Linked</title>','<title>Alpna: customer app + POS + backend</title>')
idx=re.sub(r'<meta name="claude:search" content="[^"]*">','<meta name="claude:search" content="A working demo of the Alpna fruit shop: the customer app and the real billing POS, with its owner-only shop backend, joined together on sample data. Order as a customer, accept it in the backend, then pack and bill it at the POS counter.">',idx)
idx=rp(idx,'Your backend<b id="bd" hidden></b>','POS + backend<b id="bd" hidden></b>')
idx=rp(idx,'title="Your backend" src="backend.html"','title="POS with the shop backend" src="pos.html"')
idx=rp(idx,"say('1. Sign in with any number and PIN, then send an order.')","say('1. Customer app: sign in with any number and PIN, then send an order.')")
idx=rp(idx,"NEW:'2. The order has reached your backend. Open it and tap Accept order.'","NEW:'2. In the POS, tap 🛍️ Shop. The order is under Orders: tap Accept order.'")
idx=rp(idx,"ACCEPTED:'3. Accepted. The customer now sees Confirmed. Packing takes a few seconds in this demo.'","ACCEPTED:'3. Accepted: it is now a normal POS order. Close the Shop panel, find it in the POS orders, move it to Dispatch, then check it out. The customer sees each step.'")
idx=rp(idx,"READY:'4. Packed. The customer now sees Ready.'","READY:'4. In Dispatch: the customer sees Ready. Check it out in the POS to bill it.'")
idx=rp(idx,"DONE:'5. Completed. It now counts in Insights and in the customer history.'","DONE:'5. Billed and completed: a real POS bill, stock went down, and the customer sees Completed.'")
open('previews/all/index.html','w').write(idx)
print('previews/all written', len(pos))
