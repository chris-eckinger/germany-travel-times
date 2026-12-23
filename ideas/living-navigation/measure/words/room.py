"""Room to live: travel time with crowded tiles faded. Uses T.npy, all.npz, cand.bin, st.npz. Picture and figures."""
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.spatial import cKDTree
z=np.load('../laser/all.npz'); la,lo=z['s_latitude_e7']/1e7,z['s_longitude_e7']/1e7; pop=z['s_population'].astype(float); n=z['s_n']; k=np.cos(np.radians(51)); x=lo*111.32*k; y=la*111.32
tr=cKDTree(np.c_[x,y]); live=np.flatnonzero((pop>=20)&(n>0)); C=np.fromfile('cand.bin','<i4')[:80]; T=np.load('T.npy',mmap_mode='r')
st=np.load('st.npz'); X,Y=st['X'][C]/1000,st['Y'][C]/1000
def near(p): return np.array([pop[i].sum() for i in tr.query_ball_point(np.c_[x[p],y[p]],1.0)])
r=np.random.default_rng(4); rows=[]
for c in range(80):
    t=np.asarray(T[c]); ok=live[t[live]<45]
    if pop[ok].sum()<50000: continue
    h=r.choice(ok,400,p=pop[ok]/pop[ok].sum()); m=near(h); rows.append([pop[ok].sum(),*(100*(m<v).mean() for v in (2000,5000,10000)),np.corrcoef(np.log(m),t[h])[0,1]**2])
R=np.array(rows); print(len(R),'goals; of residents within 45 min: share with <2000, <5000, <10000 neighbours within 1 km (median goal, lowest, highest)'); print(np.round(np.median(R,0),2)); print(np.round(R.min(0),2)); print(np.round(R.max(0),2))
c=int(np.argmin(np.hypot(X-13.369*111.32*k,Y-52.525*111.32))); print('goal nearest Berlin Hbf, km off %.1f'%np.hypot(X-13.369*111.32*k,Y-52.525*111.32)[c])
t=np.asarray(T[c]); w=live[(abs(x[live]-X[c])<32)&(abs(y[live]-Y[c])<26)]; m=near(w)
co=['#1f8a2f','#8fdc7f','#9cc9f0','#4b78b8','#0b2f6b','#ffe08a','#d97a00','#ffc4bb']; ed=[15,30,40,50,60,90,120]
W,H,S=560,480,8.6; im=Image.new('RGB',(3*W,H),'white'); d=ImageDraw.Draw(im); font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
for g,(l,s) in enumerate(zip((1e9,8000,3000),('Today: travel time only','Up to 8,000 neighbours within 1 km','Up to 3,000 neighbours within 1 km'))):
    q=m<=l; px=g*W+W/2+(x[w]-X[c])*S; py=H/2+14-(y[w]-Y[c])*S
    for u in np.argsort(q,kind='stable'):
        d.ellipse((px[u]-1.9,py[u]-1.9,px[u]+1.9,py[u]+1.9),fill=co[np.searchsorted(ed,t[w][u],'right')] if q[u] else '#dedede')
    d.rectangle((g*W,0,g*W+W,27),fill='white'); d.text((g*W+12,5),s,fill='black',font=font); gx,gy=g*W+W/2,H/2+14; d.ellipse((gx-5,gy-5,gx+5,gy+5),fill='black',outline='white',width=2)
    if g: d.rectangle((g*W-2,0,g*W+2,H),fill='white')
    print(s,'| residents within 45 min',int(pop[w][q&(t[w]<45)].sum()),'| quickest tile %.0f, quickest 1%% %.0f min'%(t[w][q].min(),np.percentile(t[w][q],1)))
im.save('quiet.png')
