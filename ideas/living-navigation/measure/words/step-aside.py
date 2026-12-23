import sys,numpy as np; from scipy.spatial import cKDTree; sys.path.insert(0,'../dbl/prep')
from container import read_container
z=np.load('../laser/all.npz'); la,lo=z['s_latitude_e7']/1e7,z['s_longitude_e7']/1e7; pop=z['s_population']; T=np.load('T.npy',mmap_mode='r')
k0=111.32*np.cos(np.radians(51)); live=np.flatnonzero((pop>=20)&(z['s_n']>0)); XY=np.c_[lo[live]*k0,la[live]*111.2]; tree=cKDTree(XY); P=pop[live]/pop[live].sum(); T=np.asarray(T[:,live])
h,s=read_container('../dbl/data/built/native/stations.raw.bin'); SX=np.c_[s['longitude_e7']/1e7*k0,s['latitude_e7']/1e7*111.2]; train=s['train_station']>0
dep=np.bincount(np.memmap('../dbl/data/built/native/hops-weekday.bin',dtype='<i4',mode='r',offset=32).reshape(-1,6)[:,0],minlength=len(SX))
print('train stations',train.sum(),'with trains',(train&(dep>0)).sum()); tr=np.flatnonzero(train&(dep>0)); tt=cKDTree(SX[tr]); al=np.flatnonzero(dep>0); ta=cKDTree(SX[al])
C=np.fromfile('cand.bin','<i4')[:80]; st=np.load('st.npz'); X,Y=st['X'][C]/1000,st['Y'][C]/1000; r=np.random.default_rng(6); R=2.0
G=[];Hs=[];Hb=[];No=[];ang=[]
for _ in range(60):
    c=r.integers(80); d=np.hypot(X-X[c],Y-Y[c]); near=np.flatnonzero((d<120)&(d>0))
    if len(near)<3: continue
    g=np.r_[c,r.choice(near,3,replace=False)]; t=T[g].mean(0); p=P*(t<150); i=r.choice(len(live),400,p=p/p.sum())
    nb=tree.query_ball_point(XY[i],R); dt,js=tt.query(XY[i]); sb=ta.query_ball_point(XY[i],R)
    for a,(x,b) in enumerate(zip(i,nb)):
        b=np.array(b); best=b[np.argmin(t[b])]; gain=t[x]-t[best]
        near_to=lambda Q:b[np.argmin(np.hypot(*(XY[b]-Q).T))]
        hs=t[x]-t[near_to(SX[tr[js[a]]])] if dt[a]<=R else 0.
        q=al[np.array(sb[a],int)]; hb=t[x]-t[near_to(SX[q[np.argmax(dep[q])]])] if len(q) else 0.
        G.append(gain);Hs.append(hs);Hb.append(hb);No.append(dt[a]>R)
G,Hs,Hb,No=map(np.array,(G,Hs,Hb,No)); H=np.maximum(np.maximum(Hs,Hb),0)
print('best within 2 km: mean %.1f; to the nearest train station (median): %.1f; to the busiest stop (median): %.1f; better of the two or stay: %.1f'%(G.mean(),np.median(Hs),np.median(Hb),H.mean()))
print('missed by the rule: median %.1f, over 5 min %.0f%%, over 10 min %.0f%%; rule makes it worse: station %.0f%%, busiest %.0f%%'%(np.median(G-H),100*(G-H>5).mean(),100*(G-H>10).mean(),100*(Hs<-1).mean(),100*(Hb<-1).mean()))
print('no train station within 2 km: %.0f%% of people; gain %.1f, rule %.1f'%(100*No.mean(),G[No].mean(),H[No].mean())); print('with one: gain %.1f, nearest station (median) %.1f'%(G[~No].mean(),np.median(Hs[~No])))
