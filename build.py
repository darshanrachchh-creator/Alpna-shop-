"""Builds shop/index.html, the customer app, as one file: React code + pictures inside.
Run from the shop folder: python3 build.py"""
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
import sys
if os.environ.get('WORKERS_CI') or os.environ.get('CF_PAGES'):
    # Cloudflare's build machine: the apps in docs/ are already built and committed, so there is nothing to do
    print('Cloudflare build: docs/ is ready, skipping the build'); sys.exit(0)
import glob,os,io,base64,json,colorsys,subprocess
from PIL import Image
import numpy as np
enc=lambda im,q,a:(lambda b:(im.save(b,'WEBP',quality=q,alpha_quality=a,method=6),'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())[1])(io.BytesIO())
hx=lambda c:'#%02X%02X%02X'%tuple(int(x*255) for x in c)
img={};tint={};deep={};big={};spr={}
for f in sorted(glob.glob('assets/img/*.webp')):
    k=os.path.splitext(os.path.basename(f))[0];im=Image.open(f).convert('RGBA');a=np.asarray(im).astype(float);c=a[a[...,3]>250][:,:3];w=(c.max(1)-c.min(1))+8;avg=(c*w[:,None]).sum(0)/w.sum()/255;h,l,s=colorsys.rgb_to_hls(*avg)
    tint[k]=hx(colorsys.hls_to_rgb(h,.82,min(.5,s*.7)));deep[k]='#5B4337' if s<.3 else '#26403F' if h<.045 or h>.9 else '#3E5B49' if h<.15 else '#6B4256' if h<.45 else '#4D4A6B';img[k]=enc(im.resize((380,380),Image.LANCZOS),78,88)
    if k in('anar','dragonwhite','kiwigreen','hafus','blueberry','strawberry','applered','orange','avocado','watermelon'):big[k]=enc(im.resize((720,720),Image.LANCZOS),78,86)
for f in sorted(glob.glob('assets/spr/*.webp')):
    k=os.path.splitext(os.path.basename(f))[0];im=Image.open(f).convert('RGBA');im=im.crop(im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox());im.thumbnail((176,176),Image.LANCZOS);spr[k]=[enc(im,80,90),im.width,im.height]
wd=Image.open('assets/crate.webp').convert('RGBA');wd=wd.crop(wd.getbbox());wood=enc(wd.resize((1120,int(1120*wd.height/wd.width)),Image.LANCZOS),80,85)
deep.update(dragonwhite='#5A4566',dragonred='#5A4566',kiwigreen='#3E5B49',hafus='#6B4450',blueberry='#4D4A6B',lichi='#3E5B49',rambutan='#3E5B49',strawberry='#26403F',**{k:'#3F6656' for k in ('grapeblack','plum','mangosteen','passion','anjir','dateajwa','datekimia')})
subprocess.run(os.environ.get('ESBUILD','node_modules/.bin/esbuild')+' src/app.jsx --bundle --minify --jsx=automatic --target=es2020 --define:process.env.NODE_ENV=\'"production"\' --outfile=.out.js --log-level=warning',shell=True,check=True)
js=open('.out.js').read().replace('</script','<\\/script')
old=open('src/template.html').read();cfg=old[old.index('<script>\n/* ====='):old.index('</script>')+9]
head=old[:old.index('<script>')].replace('#2C0A1F','#26403F').replace('%232C0A1F','%2326403F').replace('Deep purple header with a white alpana','Deep sage and gold with an alpana')
html=head+cfg+'''
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Mukta+Vaani:wght@400;500;600;700&family=Rasa:wght@400;500;600&display=swap" rel="stylesheet">
<style>'''+open('src/style.css').read()+'''</style></head><body><div id="app"><div style="position:fixed;inset:0;background:#26403F;color:#F1D893;display:grid;place-items:center;font:500 52px Georgia,serif">Alpna</div></div><noscript>Please turn on JavaScript to order.</noscript>
<script>
'''+open('src/names.js').read()+'window.ALPNA={FRUITS:FRUITS,IMG:'+json.dumps(img)+',TINT:'+json.dumps(tint)+',DEEP:'+json.dumps(deep)+',BIG:'+json.dumps(big)+',SPR:'+json.dumps(spr)+',WOOD:'+json.dumps(wood)+'};</script>\n<script>'+js+'</script></body></html>'
open('index.html','w').write(html);print(len(html)//1024,'KB, js',len(js)//1024)
subprocess.run(['python3','tools/posfruit.py'],check=True)
subprocess.run(['python3','tools/site.py'],check=True)
