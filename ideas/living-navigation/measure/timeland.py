# the country redrawn: distance on the picture = travel time (plus each cell's climb, shown as printed only). usage: D=folder timeland.py OUT.jpg
import sys; from labels import *
from PIL import Image, ImageDraw
src=open(__file__.replace('timeland','embed')).read(); a=src.index('def solve'); exec(src[a:src.index('for d in (2,3')])
first=NA+NT; pop=np.fromfile(S+'/colpop.i32',np.int32); R,_=rows(); O=overall(R); K=512; A=O[NT:NT+K].astype(np.float64); D=(A[:,:K]+A[:,:K].T)/2; rng=np.random.default_rng(1)
J=np.eye(K)-1/K; w,V=np.linalg.eigh(-J@D**2@J/2); X=V[:,-2:]*np.sqrt(w[-2:]); h=np.full(K,10.)
for _ in range(12):
    T=D.copy(); np.fill_diagonal(T,0); X2,h2=solve(X,h,T,X,h,1); X=(X+X2)/2; h=(h+h2)/2
c=np.arange(first,C); f=np.arange(0,K,4); near=np.argmin(A[:,c],0); Y=np.zeros((len(c),2)); g=np.zeros(len(c))
for s in np.array_split(np.arange(len(c)),70): Y[s],g[s]=solve(X[f],h[f],A[f][:,c[s]].T,X[near[s]]+rng.normal(0,1,(len(s),2)),np.full(len(s),20.),9)
r=np.median(np.abs(np.sqrt(((Y[:,None]-X[f][None])**2).sum(-1))+h[f]+g[:,None]-A[f][:,c].T),1); print('cells whose typical error is above 60 min:',(r>60).sum(),'middle',np.median(r).round())
ok=r<90; Y,g,c=Y[ok],g[ok],c[ok]; print('left out of the picture:',(~ok).sum())
G=np.c_[lo[c]*.63,la[c]]; G=G-G.mean(0); Z=Y-Y.mean(0); u,sv,vt=np.linalg.svd(Z.T@G); Z=Z@(u@vt); Xr=(X-Y.mean(0))@(u@vt)
print('climb, minutes: lowest tenth, middle, highest tenth',np.quantile(g,[.1,.5,.9]).round()); 
W,H=760,980; im=Image.new('RGB',(2*W,H),'white'); dr=ImageDraw.Draw(im)
hue=np.arctan2(G[:,1],G[:,0]); rad=np.hypot(*G.T)/np.hypot(*G.T).max(); import colorsys
col=[tuple(int(255*v) for v in colorsys.hsv_to_rgb((t/2/np.pi)%1,.25+.65*r,.86)) for t,r in zip(hue,rad)]
def draw(P,x0,k): 
    lo_,hi=np.quantile(P,.0005,0),np.quantile(P,.9995,0); s=min((W-60)/(hi-lo_)[0],(H-60)/(hi-lo_)[1]); m=(lo_+hi)/2; f_=lambda q:(x0+W/2+(q[0]-m[0])*s,H/2-(q[1]-m[1])*s)
    for p,cc in zip(P,col): x,y=f_(p); dr.rectangle((x-k,y-k,x+k,y+k),fill=cc)
    return f_,s
if len(sys.argv)>2:      # the file of the trial page: per cell geography x y, time x y (tenths of km / tenths of a minute), climb in minutes, residents' share
    km_=G*111.2; out=np.concatenate([np.round(km_*10).astype(np.int16).T.ravel(),np.round(Z*10).clip(-32000,32000).astype(np.int16).T.ravel(),np.round(g).clip(0,2000).astype(np.int16)]); out.tofile(sys.argv[2])
draw(G,0,1); f_,s=draw(Z,W,1); L=60*s; dr.line((2*W-40-L,H-30,2*W-40,H-30),fill='black',width=4); print('black bar = 1 hour,',round(L),'px'); im.save(sys.argv[1],quality=85)
