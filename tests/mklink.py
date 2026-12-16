
import os
os.makedirs('previews/demo',exist_ok=True)
exec(open('tests/mkprev.py').read())
fk=open('tests/fake.js').read()
i=fk.index("const P=pid=>");j=fk.index("function mk(cfg",i)
fk=fk[:i]+"""const M=window.__M=window.__M||{};const P=pid=>({all(){return Object.assign({},M[pid])},put(a){const o=M[pid]||{},d={};new Set([...Object.keys(o),...Object.keys(a)]).forEach(k=>{if(o[k]!==a[k])d[k]=a[k]===undefined?null:a[k]});M[pid]=a;if(pid==='shop')parent.postMessage({ds:clone(d)},'*')}});
addEventListener('message',e=>{if(e.source!==parent||!e.data||!e.data.ds)return;const a=Object.assign({},M.shop);for(const k in e.data.ds){if(e.data.ds[k]===null)delete a[k];else a[k]=e.data.ds[k]}M.shop=a});
"""+fk[j:]
def rp(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:80]);return s.replace(a,b)
fk=rp(fk,"merge(a[path]||{},clone(d))","merge(clone(a[path]||{}),clone(d))")
fk=rp(fk,"Object.assign(a[path],clone(d))","a[path]=Object.assign({},a[path],clone(d))")
fk=rp(fk,"U=a.__users=a.__users||{};","U=a.__users=Object.assign({},a.__users);")
fk=rp(fk,"delete a.__users[e];S.put(a)","const U=a.__users=Object.assign({},a.__users);delete U[e];S.put(a)")
# ---- backend
h=html
a=h.index('<script>')+8;b=h.index('</script>',a);h=h[:a]+fk+h[b:]
h=h.replace("tab='ins',openF","tab='orders',openF")
h=rp(h,"window.__M={shop:db,bill:{}};","""var rt={Kg:[90,140,180,240,320],Box:[650,900,1200],Kerat:[800,1100],Peti:[1400],Plate:[150,220],Dabi:[180],Can:[60],Pcs:[280]},nn=0;Object.keys(FRUITS).forEach(function(f){Object.keys(FRUITS[f].s).forEach(function(s){var k=f+'::'+s,u=unit(s);nn++;if(!live.items[k])live.items[k]={f:f,s:s,u:u,p:rt[u][nn*7%rt[u].length],on:true,st:null}})});live.settings.note='Demo: sample prices, no real orders.';
window.__M.shop=db;window.__M.bill={};parent.postMessage({ds:JSON.parse(JSON.stringify(Object.keys(db).filter(function(k){return/^(shop|pins)\\//.test(k)}).reduce(function(o,k){o[k]=db[k];return o},{})))},'*');""")
h=rp(h,"persistLocalOrders:function(){}","persistLocalOrders:function(){},queueCloudSet:function(a,b,r){var go=function(st){S.shopOrders=S.shopOrders.map(function(o){return o.id===r.id?Object.assign({},o,{stage:st}):o})};setTimeout(function(){go('DISPATCH')},9000);setTimeout(function(){go('DISPATCHED')},19000)}")
open('previews/demo/backend.html','w').write(h)
# ---- shop
s=open('index.html').read()
import re
s=re.sub(r'var SHOP_FIREBASE_CONFIG = [^;]*;','var SHOP_FIREBASE_CONFIG = {apiKey:"demo",projectId:"shop"};',s,count=1)
assert 'apiKey:"demo"' in s
s=rp(s,"<body><div id=\"app\">","<body><script>"+fk+";parent.postMessage({hello:1},'*');</script><div id=\"app\">")
open('previews/demo/shop.html','w').write(s)
open('previews/demo/index.html','w').write("""<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Alpna Shop and Backend, Linked</title>
<meta name="claude:search" content="A working demo of the Alpna fruit shop and its back office joined together. Place an order in the customer app and see it arrive in the backend, accept it, and watch the customer's tracking change. Sample data only.">
<link href="https://fonts.googleapis.com/css2?family=Mukta+Vaani:wght@500;600&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0}html,body{height:100%}body{background:#0C1845;color:#F1D893;font:500 15px/1.35 "Mukta Vaani",system-ui,sans-serif;display:flex;flex-direction:column;height:100dvh;overflow:hidden}
nav{display:flex;gap:6px;padding:8px 10px 6px}nav button{flex:1;min-height:46px;border:1.5px solid #8A6A2C;border-radius:12px;background:none;color:inherit;font:inherit;font-weight:600;cursor:pointer}nav [aria-pressed=true]{background:linear-gradient(105deg,#C99A3F,#F1D893 45%,#C08F35);color:#0E1433}nav b[hidden]{display:none!important}nav b{display:inline-block;background:#9B1731;color:#fff;border-radius:99px;min-width:22px;padding:0 6px;margin-left:6px}
#st{padding:0 14px 8px;color:#E8E6F2;min-height:28px}main{flex:1;display:flex;min-height:0;position:relative;background:#F5EFE0}iframe{border:0;width:100%;height:100%;position:absolute;inset:0;background:#F5EFE0}iframe.off{visibility:hidden}:focus-visible{outline:3px solid #fff;outline-offset:2px}
@media(min-width:900px){nav{display:none}#st{padding:12px 18px;font-size:17px}main{gap:10px;background:#0C1845;padding:0 10px 10px}iframe,iframe.off{position:static;visibility:visible;border-radius:16px}#s{flex:0 0 400px;width:400px}#b{flex:1;width:auto}}</style></head><body>
<nav aria-label="Choose a side"><button id="n1" aria-pressed="true">Customer app</button><button id="n2" aria-pressed="false">Your backend<b id="bd" hidden></b></button></nav><p id="st" role="status"></p><main><iframe id="b" class="off" title="Your backend" src="backend.html"></iframe><iframe id="s" title="Customer app" src="shop.html"></iframe></main>
<script>{const $=i=>document.getElementById(i),S=$('s'),B=$('b');let pub={},mine=new Set(),n=0;const say=t=>{$('st').textContent=t};say('1. Sign in with any number and PIN, then send an order.');
const show=x=>{S.classList.toggle('off',x);B.classList.toggle('off',!x);$('n1').setAttribute('aria-pressed',!x);$('n2').setAttribute('aria-pressed',x);if(x){n=0;$('bd').hidden=true}};$('n1').onclick=()=>show(false);$('n2').onclick=()=>show(true);
const T={NEW:'2. The order has reached your backend. Open it and tap Accept order.',ACCEPTED:'3. Accepted. The customer now sees Confirmed. Packing takes a few seconds in this demo.',READY:'4. Packed. The customer now sees Ready.',DONE:'5. Completed. It now counts in Insights and in the customer history.',CANCELLED:'The order was cancelled, and both sides show it.',DECLINED:'Declined. The customer can see that.'};
addEventListener('message',e=>{const d=e.data;if(!d||(!d.ds&&!d.hello))return;if(e.source===S.contentWindow){if(d.hello){S.contentWindow.postMessage({ds:pub},'*');return}for(const k in d.ds){mine.add(k);if(k.startsWith('orders/')&&d.ds[k]){say(T[d.ds[k].status]||'');if(d.ds[k].status==='NEW'){$('bd').textContent=++n;$('bd').hidden=false}}}B.contentWindow.postMessage({ds:d.ds},'*')}
else if(e.source===B.contentWindow&&d.ds){const o={};for(const k in d.ds){if(/^(shop|pins|photos)\\//.test(k)||k==='__users'||mine.has(k)){o[k]=d.ds[k];if(/^(shop|pins|photos)\\//.test(k)||k==='__users')pub[k]=d.ds[k];if(k.startsWith('orders/')&&d.ds[k])say(T[d.ds[k].status]||'')}}if(Object.keys(o).length)S.contentWindow.postMessage({ds:o},'*')}});}</script></body></html>""")
# the POS's own copy of the PDF maker (used when cdnjs cannot be reached)
import shutil
shutil.copytree('pos/vendor', 'previews/demo/vendor', dirs_exist_ok=True)
