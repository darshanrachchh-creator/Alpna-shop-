"""Home Screen icons (iPhone and Android) for the three web apps: shop (customer app), pos and owner. Used by site.py and posfruit.py."""
import os
from PIL import Image,ImageDraw,ImageFilter
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOOK={'shop':('#26403F','#E2C27A','hafus'),'pos':('#0C1845','#C99A3F','applered'),'owner':('#F1D893','#0C1845','hafus')}
def icon(n,kind='shop',pad=.16):
  bg,ring,fruit=LOOK[kind]
  im=Image.new('RGBA',(n,n),bg);d=ImageDraw.Draw(im);w=max(2,n//(40 if kind=='owner' else 64));m=int(n*.07)
  d.ellipse([m,m,n-m,n-m],outline=ring,width=w)
  f=Image.open(os.path.join(R,'assets/spr',fruit+'.webp')).convert('RGBA');f=f.crop(f.getchannel('A').getbbox());s=int(n*(1-2*pad-.06));f.thumbnail((s,s),Image.LANCZOS)
  sh=Image.new('RGBA',im.size,(0,0,0,0));a=f.getchannel('A').point(lambda v:int(v*.35));x,y=(n-f.width)//2,(n-f.height)//2
  sh.paste((0,0,0,255),(x,y+n//40),a);im=Image.alpha_composite(im,sh.filter(ImageFilter.GaussianBlur(max(1,n//60))));im.alpha_composite(f,(x,y))
  if kind=='owner':  # a navy key badge: the owner's app
    r=int(n*.17);cx,cy=n-int(n*.25),n-int(n*.25);d=ImageDraw.Draw(im);d.ellipse([cx-r,cy-r,cx+r,cy+r],fill='#0C1845',outline='#F1D893',width=max(1,n//90))
    k=r*.42;d.ellipse([cx-k*1.6,cy-k*.9,cx-k*.0,cy+k*.7],outline='#F1D893',width=max(2,n//45));d.line([cx-k*.1,cy-k*.1,cx+k*1.3,cy-k*.1],fill='#F1D893',width=max(2,n//45));d.line([cx+k*.9,cy-k*.1,cx+k*.9,cy+k*.6],fill='#F1D893',width=max(2,n//50))
  return im.convert('RGB')
