"""Puts fruit pictures and customer names into the POS block (pos/index.html, between FRUITPICS markers),
so the POS shows a picture and a plain name on every fruit button. Run by build.py; uses src/names.js and assets/img."""
import os,io,re,json,glob,base64,subprocess
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d=json.loads(subprocess.run(['node','-e',"const fs=require('fs');eval(fs.readFileSync(process.argv[1],'utf8')+';process.stdout.write(JSON.stringify({FRUITS,GUESS}))')",os.path.join(R,'src/names.js')],capture_output=True,text=True,check=True).stdout)
def enc(f):
    im=Image.open(f).convert('RGBA');im=im.crop(im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox());im.thumbnail((112,112),Image.LANCZOS)
    b=io.BytesIO();im.save(b,'WEBP',quality=72,alpha_quality=80,method=6);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
img={os.path.splitext(os.path.basename(f))[0]:enc(f) for f in sorted(glob.glob(os.path.join(R,'assets/img/*.webp')))}
n={k:[v['n'],v.get('g',''),v['k'],v.get('c','daily')] for k,v in d['FRUITS'].items()}
s={k:{a:(b+[None])[:2] for a,b in v['s'].items()} for k,v in d['FRUITS'].items()}
g=[[x[0],x[1],x[2],x[4],x[3]] for x in d['GUESS']]  # regex, name, Gujarati, picture, shelf
for k in [v[2] for v in n.values()]+[x[3] for x in g]+[b[1] for v in s.values() for b in v.values() if b[1]]:
    assert k in img,'no picture for '+k
FP=json.dumps({'n':n,'s':s,'g':g,'i':img},ensure_ascii=False,separators=(',',':'))
p=os.path.join(R,'pos/index.html');h=open(p,encoding='utf8').read()
h2=re.sub(r'/\*FRUITPICS\*/.*?/\*END FRUITPICS\*/',lambda m:'/*FRUITPICS*/'+FP.replace('</','<\\/')+'/*END FRUITPICS*/',h,count=1,flags=re.S)
assert '/*FRUITPICS*/' in h2
if h2!=h:open(p,'w',encoding='utf8').write(h2)
print('POS fruit pictures:',len(img),'pictures,',len(FP)//1024,'KB')
