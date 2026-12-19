"""Writes site/: the three web apps ready for free hosting (GitHub Pages on a public repo), each opens like an app
from the iPhone Home Screen (Safari, Share, Add to Home Screen) and on Android (Chrome, Install app):
  site/          customer app (index.html), its icons and manifest
  site/pos/      the POS (billing at the counter), from pos/index.html, with vendor/ so bill PDFs work offline
  site/owner/    the owner app (same file, window.ALPNA_APP='owner')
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
out('site','shop','Alpna Fruit','Alpna Fruit','Order fresh fruit from Alpna for delivery or pickup.','#26403F')
shutil.copy('index.html','site/index.html');open('site/.nojekyll','w').close()
pos=open('pos/index.html',encoding='utf-8').read()
def rp(s,a,b):
  assert s.count(a)==1,a;return s.replace(a,b)
def head(s,title):  # Home Screen app: its own name and icon, a status bar that does not cover the top bar, room for the home bar
  s=rp(s,'user-scalable=no">','user-scalable=no, viewport-fit=cover">')
  s=rp(s,'<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">','<meta name="apple-mobile-web-app-status-bar-style" content="default">')
  s=rp(s,'<meta name="apple-mobile-web-app-title" content="Alpna Fruit POS">','<meta name="apple-mobile-web-app-title" content="'+title+'">')
  s=rp(s,'<link id="dynamicManifestLink" rel="manifest" href="">','<link rel="manifest" href="manifest.webmanifest">')
  return rp(s,'<link id="appleTouchIconLink" rel="apple-touch-icon" href="">','<link rel="apple-touch-icon" href="apple-touch-icon.png">')
for d,kind,title,desc in (('site/pos','pos','Alpna POS','Billing at the Alpna Fruit counter.'),('site/owner','owner','Alpna Owner','Orders, prices, customers and wholesale for the Alpna Fruit owner.')):
  out(d,kind,title,title,desc,'#0C1845')
  s=head(pos,title)
  if kind=='owner':s=rp(rp(s,'<head>\n',"<head>\n    <script>window.ALPNA_APP='owner'</script>\n"),'<title>Alpna Fruit POS — 8-Device Mobile Billing App</title>','<title>Alpna Owner</title>')
  else:s=rp(s,'<title>Alpna Fruit POS — 8-Device Mobile Billing App</title>','<title>Alpna POS</title>')
  open(d+'/index.html','w',encoding='utf-8').write(s)
  if os.path.isdir(d+'/vendor'):shutil.rmtree(d+'/vendor')
  shutil.copytree('pos/vendor',d+'/vendor')
print('site/ ready: customer app, pos/, owner/')
