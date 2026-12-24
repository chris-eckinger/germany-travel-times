"""spain.py SCRATCH: Spain close up, one colour per 12 minutes (rainbow, only to see shapes), stations as dots; and what is in the middle of the brown spots."""
import numpy as np,json,sys,colorsys
from PIL import Image
S=sys.argv[1]+'/';D=S+'sc/europe/';a=np.load(S+'ea/large.npy');la=np.fromfile(D+'tile_latitudeE7.Int32Array','i4')[a]/1e7;lo=np.fromfile(D+'tile_longitudeE7.Int32Array','i4')[a]/1e7;m=np.load(S+'rk/mean.npy');cap=np.load(S+'rk/cap.npy')
w,E,s0,n=-7.8,1,36.6,43.6;W=1500;s=W/(E-w);f=1/np.cos(np.radians(40));i=np.flatnonzero((lo>w)&(lo<E)&(la>s0)&(la<n))
H=int((n-s0)*s*f)+4;im=np.full((H,W+4,3),255,'u1');X=((lo[i]-w)*s).astype(int);Y=((n-la[i])*s*f).astype(int)
q=((m[i]-1180)//12).clip(0,21).astype(int);pal=np.array([[int(255*c) for c in colorsys.hsv_to_rgb(.8*k/21,.75,.95 if k%2 else .75)] for k in range(22)],'u1');c=pal[q];c[cap[i]>.995]=(110,80,60)
for dx in range(4):
    for dy in range(4):im[np.minimum(Y+dy,H-1),X+dx]=c
lat=np.fromfile(D+'lat.f8');lon=np.fromfile(D+'lon.f8');k=(lon>w)&(lon<E)&(lat>s0)&(lat<n);x=((lon[k]-w)*s).astype(int);y=((n-lat[k])*s*f).astype(int)
im[y,x]=0;Image.fromarray(im).save(S+'rk/spain.png')
