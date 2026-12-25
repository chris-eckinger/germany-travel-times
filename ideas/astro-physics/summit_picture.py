"""Phone-sized picture of the map with the minutes written at the summits. summit_picture.py LAT LON KM_WIDE OUT"""
import sys,re,json,subprocess,pickle,numpy as np
from PIL import Image,ImageDraw,ImageFont
la0,lo0,wide,out=float(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3]),sys.argv[4]
src=open('lab/summits.py').read().split("xy=np.c_")[0];sys.argv=['x','wt/launch/docs/data/stations.d4ba85e360.bin'];exec(src)
from scipy.spatial import cKDTree
C=[tuple(int(h[i:i+2],16) for i in (1,3,5)) for h in open('lab/colours.txt').read().split()]
B=[15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]
v,s=pickle.load(open('lab/summits.pkl','rb'))['Berlin','00']
W,H=780,1300;k=W/wide;X=lambda o:(o-lo0)*111.3*np.cos(np.radians(la0))*k+W/2;Y=lambda a:H/2-(a-la0)*111.2*k
px,py=X(lo),Y(la);m=(px>-20)&(px<W+20)&(py>-20)&(py<H+20);idx=np.flatnonzero(m)
gy,gx=np.mgrid[0:H,0:W];d,j=cKDTree(np.c_[px[idx],py[idx]]).query(np.c_[gx.ravel(),gy.ravel()])
c=np.array(C)[np.minimum(np.searchsorted(B,v[idx[j]],'left'),len(C)-1)];c=np.where((d<.75*k)[:,None],c,(214,226,236)).reshape(H,W,3).astype('u1')
im=Image.fromarray(c);im2=im.copy();dr=ImageDraw.Draw(im2);F=ImageFont.truetype(open('lab/font.txt').read().strip(),25);S=ImageFont.truetype(open('lab/font.txt').read().strip(),20)
f=s[(s[:,1]<9e8)&(s[:,1]>=20)&(s[:,2]>=50)];f=f[np.argsort(-f[:,1]*np.sqrt(f[:,2]))];used=[];n=0
for t,pr,z,_ in f:
    t=int(t);x,y=px[t],py[t]
    if not(45<x<W-45 and 30<y<H-30):continue
    h,mi=divmod(int(round(v[t])),60);T=f'{h}:{mi:02d}';w=dr.textlength(T,F);box=(x+8,y-15,x+14+w,y+15)
    if any(box[0]<u[2]+14 and u[0]<box[2]+14 and box[1]<u[3]+10 and u[1]<box[3]+10 for u in used):continue
    used.append((x-6,)+box[1:]);n+=1;dr.polygon([(x-7,y+6),(x+7,y+6),(x,y-7)],fill=(25,25,30),outline='white');dr.text((x+11,y-15),T,font=F,fill=(20,20,25),stroke_width=3,stroke_fill='white')
    print(T,name(t),end=' | ')
    if n>=22:break
o=Image.new('RGB',(2*W+20,H),'white');o.paste(im,(0,0));o.paste(im2,(W+20,0));o.save(out)
