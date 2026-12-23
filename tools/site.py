"""Writes docs/: the three web apps ready for free hosting (GitHub Pages on a public repo), each opens like an app
from the iPhone Home Screen (Safari, Share, Add to Home Screen) and on Android (Chrome, Install app):
  docs/          customer app (index.html), its icons and manifest
  docs/pos/      the POS (billing at the counter), from pos/index.html, with vendor/ so bill PDFs work offline
  docs/owner/    the owner app (same file, window.ALPNA_APP='owner')
Run by build.py. Upload the folder's files to the hosting repo's root."""
import os,json,shutil,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from icons import icon
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.chdir(R)
def out(d,kind,name,short,desc,bg):
  os.makedirs(d,exist_ok=True)
  for n,f in ((180,'apple-touch-icon.png'),(192,'icon-192.png'),(512,'icon-512.png')):icon(n,kind).save(os.path.join(d,f),optimize=True)
  icon(512,kind,.24).save(os.path.join(d,'icon-mask.png'),optimize=True)
  json.dump({"name":name,"short_name":short,"start_url":"./","scope":"./","display":"standalone","background_color":bg,"theme_color":bg,"description":desc,
    "icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-mask.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},
    open(os.path.join(d,'manifest.webmanifest'),'w'),indent=1)
out('docs','shop','Alpna Fruit','Alpna Fruit','Order fresh fruit from Alpna for delivery or pickup.','#26403F')
shutil.copy('index.html','docs/index.html');open('docs/.nojekyll','w').close()
pos=open('pos/index.html',encoding='utf-8').read()
def rp(s,a,b):
  assert s.count(a)==1,a;return s.replace(a,b)
def head(s,title):  # Home Screen app: its own name and icon, a status bar that does not cover the top bar, room for the home bar
  s=rp(s,'user-scalable=no">','user-scalable=no, viewport-fit=cover">')
  s=rp(s,'<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">','<meta name="apple-mobile-web-app-status-bar-style" content="default">')
  s=rp(s,'<meta name="apple-mobile-web-app-title" content="Alpna Fruit POS">','<meta name="apple-mobile-web-app-title" content="'+title+'">')
  s=rp(s,'<link id="dynamicManifestLink" rel="manifest" href="">','<link rel="manifest" href="manifest.webmanifest">')
  return rp(s,'<link id="appleTouchIconLink" rel="apple-touch-icon" href="">','<link rel="apple-touch-icon" href="apple-touch-icon.png">')
# the shop cloud (src/template.html) is filled in on the hosted POS and owner app, so no phone has to paste it (not secret)
import re,subprocess
m=re.search(r'^var SHOP_FIREBASE_CONFIG = (\{.*?\});',open('src/template.html',encoding='utf-8').read(),re.M)
SHOPCFG=subprocess.run(['node','-e','process.stdout.write(JSON.stringify('+m.group(1)+'))'],capture_output=True,text=True,check=True).stdout if m else ''
BILLCFG=open('src/billing-config.json',encoding='utf-8').read().strip() if os.path.exists('src/billing-config.json') else ''
def shopcfg(s):
  # filled in once per phone (alpna_cfg_seeded), so "Use Local Only" or unlinking on that phone stays as the owner chose
  js=''
  if SHOPCFG:js+='localStorage.setItem("alpna_webshop_cfg",'+json.dumps(SHOPCFG)+');'
  if BILLCFG:js+='if(!localStorage.getItem("fruit_pos_firebase_cfg_v5"))localStorage.setItem("fruit_pos_firebase_cfg_v5",'+json.dumps(BILLCFG)+');'
  if not js:return s
  js='if(!localStorage.getItem("alpna_cfg_seeded")){'+js.replace('localStorage.setItem("alpna_webshop_cfg"','if(!localStorage.getItem("alpna_webshop_cfg"))localStorage.setItem("alpna_webshop_cfg"',1)+'localStorage.setItem("alpna_cfg_seeded","1")}'
  # the shop config stays known to the page, so after an unlink "Connect Alpna shop" links it again in one tap
  known='window.ALPNA_SHOP_CFG='+SHOPCFG+';' if SHOPCFG else ''
  return rp(s,'<head>\n','<head>\n    <script>try{'+known+js+'}catch(e){}</script>\n')
for d,kind,title,desc in (('docs/pos','pos','Alpna POS','Billing at the Alpna Fruit counter.'),('docs/owner','owner','Alpna Owner','Orders, prices, customers and wholesale for the Alpna Fruit owner.')):
  out(d,kind,title,title,desc,'#0C1845')
  s=shopcfg(head(pos,title))
  if kind=='owner':s=rp(rp(s,'<head>\n',"<head>\n    <script>window.ALPNA_APP='owner'</script>\n"),'<title>Alpna Fruit POS — 8-Device Mobile Billing App</title>','<title>Alpna Owner</title>')
  else:s=rp(s,'<title>Alpna Fruit POS — 8-Device Mobile Billing App</title>','<title>Alpna POS</title>')
  open(d+'/index.html','w',encoding='utf-8').write(s)
  if os.path.isdir(d+'/vendor'):shutil.rmtree(d+'/vendor')
  shutil.copytree('pos/vendor',d+'/vendor')
# the customer app's pin map loads Leaflet from here first (same site, no CDN needed)
if os.path.isdir('docs/vendor'):shutil.rmtree('docs/vendor')
shutil.copytree('pos/vendor/leaflet','docs/vendor/leaflet')
# docs/rules.html: the Firebase rules with a Copy button, easy to copy on a phone (rules hold no secrets)
import html as H
def rb(t,f,note):
  return '<section><h2>'+t+'</h2><p>'+note+'</p><button onclick="cp(this)">Copy</button><textarea readonly rows="8">'+H.escape(open(f,encoding='utf-8').read())+'</textarea></section>'
open('docs/rules.html','w',encoding='utf-8').write('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Alpna Firebase rules</title>'
 '<style>body{font:17px/1.5 -apple-system,system-ui,sans-serif;margin:0;padding:18px;background:#F6F2E8;color:#12172E}h1{font-size:24px;margin:0 0 6px}h2{font-size:20px;margin:0}section{background:#fff;border:1px solid #EDE6D4;border-radius:16px;padding:16px;margin:16px 0}p{margin:4px 0 12px;color:#5F5C70}'
 'button{width:100%;min-height:54px;border:0;border-radius:14px;background:#0C1845;color:#F1D893;font-size:19px;font-weight:700}textarea{width:100%;box-sizing:border-box;margin-top:12px;font:12px/1.4 ui-monospace,Menlo,monospace;border:1px solid #EDE6D4;border-radius:10px;padding:8px}</style></head><body>'
 '<h1>Firebase rules</h1><p>Tap Copy, then in the Firebase console: Firestore Database, Rules, select all the old text, paste, Publish.</p>'
 +rb('Shop project (alpnapos)','firestore.rules','For the shop cloud the customer app uses.')
 +rb('Billing project (new)','billing.rules','For the new billing cloud of the reworked POS.')
 +'<script>function cp(b){var t=b.nextElementSibling;t.focus();t.select();t.setSelectionRange(0,t.value.length);var ok=function(){b.textContent="Copied. Now paste it in Firebase."},no=function(){try{document.execCommand("copy");ok()}catch(e){b.textContent="Select the text below and copy it"}};'
 'if(navigator.clipboard)navigator.clipboard.writeText(t.value).then(ok,no);else no()}</script></body></html>')
print('docs/ ready: customer app, pos/, owner/')
