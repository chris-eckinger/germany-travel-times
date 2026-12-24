"""draw2.py SCRATCH OUT 'borders in hours' colour ... : the picture with these borders and colours (r,g,b); out of reach in mauve."""
import numpy as np,json,sys
from PIL import Image,ImageDraw,ImageFont
S=sys.argv[1]+'/';D=S+'sc/europe/';a=np.load(S+'ea/large.npy');la=np.fromfile(D+'tile_latitudeE7.Int32Array','i4')[a]/1e7;lo=np.fromfile(D+'tile_longitudeE7.Int32Array','i4')[a]/1e7;m=np.load(S+'rk/mean.npy')/60;cap=np.load(S+'rk/cap.npy')
e=json.loads(sys.argv[3]);cols=[tuple(map(int,c.split(','))) for c in sys.argv[4:]]+[(136,96,120)];assert len(cols)==len(e)+2
W=1500;w,E=-25,35;y=lambda t:np.log(np.tan(np.pi/4+np.radians(t)/2));s=W/np.radians(E-w);top=y(71.3);H=int((top-y(34.4))*s);X=((np.radians(lo-w))*s).astype(int);Y=((top-y(la))*s).astype(int);im=np.full((H,W,3),244,'u1');k=np.where(cap>.995,len(e)+1,np.searchsorted(e,m,'right'));p=np.array(cols,'u1');ok=(X>=0)&(X<W-1)&(Y>=0)&(Y<H-1);o=np.argsort(-m);o=o[ok[o]];im[Y[o],X[o]+1]=p[k[o]];im[Y[o],X[o]]=p[k[o]]
im=Image.fromarray(im);d=ImageDraw.Draw(im);f=ImageFont.load_default(18);h=lambda v:f'{int(v)}:{round(v%1*60):02d} h'
for i,c in enumerate(cols):d.rectangle([14,560+i*26,42,580+i*26],fill=c);d.text((50,559+i*26),'under '+h(e[i]) if i<len(e) else 'up to 24 h' if i==len(e) else 'over 24 h to almost everyone',fill=(0,0,0),font=f)
im.save(sys.argv[2])
