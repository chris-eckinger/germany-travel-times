"""One region away from the best area, three ways to colour it: usual colours, the trial counted from the shortest time anywhere, and counted from the shortest time in view. Tiles with residents only. Reads all.npz, T.npy, cand.bin, st.npz."""
import numpy as np
from PIL import Image,ImageDraw,ImageFont
z=np.load('../laser/all.npz'); pop=z['s_population'].astype(float); n=z['s_n']; L=np.flatnonzero((pop>=1)&(n>0)); lo,la=z['s_longitude_e7'][L]/1e7,z['s_latitude_e7'][L]/1e7; T=np.load('T.npy',mmap_mode='r'); st=np.load('st.npz'); C=np.fromfile('cand.bin','<i4')[:80]
G=[35,4,12,51,11]                                                  # stations in Frankfurt, Nuremberg, Hanover, Erfurt, Leipzig
t=np.mean([np.asarray(T[c])[L] for c in G],0); t=np.where(t<1e6,t,1e9)
rg=[((165,230,140),(31,122,44),30,[15]),((156,205,247),(10,47,110),60,[40,50]),((255,229,143),(212,120,0),120,[90]),((255,189,179),(66,0,11),360,[180,240,300]),((220,198,247),(44,10,88),1440,[480,720,1080])]
E=[];K=[]
for p,s,u,b in rg:
    m=len(b)+1; K+=[tuple(int(p[i]+(s[i]-p[i])*j/(m-1)) for i in range(3)) for j in range(m)]; E+=b+[u]
E=E[:-1]; WC=[tuple(int(h[i:i+2],16) for i in (1,3,5)) for h in ("#a8ffe9","#52d6bf","#18a695","#087b70","#054a45","#2a1466")]; WE=[15,30,45,60,120]
cy,cx=48.78,9.18; half=45; S=9; W=H=2*half*S; X=((lo-cx)*np.cos(np.radians(cy))*111.32+half)*S; Y=(half-(la-cy)*111.2)*S; v=(X>-9)&(X<W+9)&(Y>-9)&(Y<H+9); q=t[v]; print('shortest anywhere %.0f, in view %.0f, 9 of 10 within %.0f'%(t.min(),q.min(),np.percentile(q,90)))
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s); im=Image.new('RGB',(3*W+80,H+110),'white'); d=ImageDraw.Draw(im); hm=lambda m:f'{int(m)//60} h {int(m)%60:02d}'
for i,(ti,B,P,o) in enumerate((('Usual colours',E,K,0),(f'Trial now: from the shortest anywhere ({hm(t.min())})',WE,WC,t.min()),(f'From the shortest in view ({hm(q.min())})',WE,WC,q.min()))):
    pa=Image.new('RGB',(W,H),(243,241,236)); e=ImageDraw.Draw(pa); s=np.digitize(q-o,B)
    for a,b,c in zip(X[v],Y[v],s): c=tuple(int(.75*u+.25*243) for u in P[c]); e.regular_polygon((a,b,3.9),6,fill=c)
    im.paste(pa,(20+i*(W+20),60)); d.text((20+i*(W+20),20),ti,fill=(30,30,30),font=F(24)); print(ti,np.round(np.bincount(s,minlength=len(P))/len(s),2))
d.text((20,H+72),'Area around Stuttgart, 90 km wide; average from five cities (Frankfurt, Nuremberg, Hanover, Erfurt, Leipzig), Mon-Thu, 8:00-20:00. Tiles with residents only.',fill=(90,90,90),font=F(20)); im.save('window_view.png')
