"""Builds shop/index.html, the customer app, as one file: React code + pictures inside.
Run from the shop folder: python3 build.py"""
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
import glob,os,io,base64,json,colorsys,subprocess
from PIL import Image
import numpy as np
enc=lambda im,q,a:(lambda b:(im.save(b,'WEBP',quality=q,alpha_quality=a,method=6),'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())[1])(io.BytesIO())
hx=lambda c:'#%02X%02X%02X'%tuple(int(x*255) for x in c)
img={};tint={};deep={};big={};spr={}
for f in sorted(glob.glob('assets/img/*.webp')):
    k=os.path.splitext(os.path.basename(f))[0];im=Image.open(f).convert('RGBA');a=np.asarray(im).astype(float);c=a[a[...,3]>250][:,:3];w=(c.max(1)-c.min(1))+8;avg=(c*w[:,None]).sum(0)/w.sum()/255;h,l,s=colorsys.rgb_to_hls(*avg)
    tint[k]=hx(colorsys.hls_to_rgb(h,.78,min(.72,s*.95)));deep[k]='#3A0D14' if s<.3 else '#0C1845' if h<.045 or h>.9 else '#063A2E' if h<.15 else '#5E0A2C' if h<.45 else '#351452';img[k]=enc(im.resize((380,380),Image.LANCZOS),78,88)
    if k in('anar','dragonwhite','kiwigreen','hafus','blueberry'):big[k]=enc(im.resize((800,800),Image.LANCZOS),80,88)
for f in sorted(glob.glob('assets/spr/*.webp')):
    k=os.path.splitext(os.path.basename(f))[0];im=Image.open(f).convert('RGBA');im=im.crop(im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox());im.thumbnail((176,176),Image.LANCZOS);spr[k]=[enc(im,80,90),im.width,im.height]
wd=Image.open('assets/crate.webp').convert('RGBA');wd=wd.crop(wd.getbbox());wood=enc(wd.resize((1120,int(1120*wd.height/wd.width)),Image.LANCZOS),80,85)
deep.update(dragonwhite='#43104F',dragonred='#43104F',kiwigreen='#063A2E',hafus='#5E0A20',blueberry='#351452',lichi='#063A2E',rambutan='#063A2E',strawberry='#0C1845',**{k:'#0B5A48' for k in ('grapeblack','plum','mangosteen','passion','anjir','dateajwa','datekimia')})
subprocess.run(os.environ.get('ESBUILD','node_modules/.bin/esbuild')+' src/app.jsx --bundle --minify --jsx=automatic --target=es2020 --define:process.env.NODE_ENV=\'"production"\' --outfile=.out.js --log-level=warning',shell=True,check=True)
js=open('.out.js').read().replace('</script','<\\/script')
old=open('src/template.html').read();cfg=old[old.index('<script>\n/* ====='):old.index('</script>')+9]
head=old[:old.index('<script>')].replace('#2C0A1F','#0C1845').replace('%232C0A1F','%230C1845').replace('Deep purple header with a white alpana','Royal sapphire and gold with an alpana')
html=head+cfg+'''
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Mukta+Vaani:wght@400;500;600;700&family=Rasa:wght@400;500;600&display=swap" rel="stylesheet">
<style>'''+open('src/style.css').read()+'''</style></head><body><div id="app"><div style="position:fixed;inset:0;background:#0C1845;color:#F1D893;display:grid;place-items:center;font:500 52px Georgia,serif">Alpna</div></div><noscript>Please turn on JavaScript to order.</noscript>
<script>
'''+open('src/names.js').read()+'window.ALPNA={FRUITS:FRUITS,IMG:'+json.dumps(img)+',TINT:'+json.dumps(tint)+',DEEP:'+json.dumps(deep)+',BIG:'+json.dumps(big)+',SPR:'+json.dumps(spr)+',WOOD:'+json.dumps(wood)+'};</script>\n<script>'+js+'</script></body></html>'
open('index.html','w').write(html);print(len(html)//1024,'KB, js',len(js)//1024)
subprocess.run(['python3','tools/posfruit.py'],check=True)
