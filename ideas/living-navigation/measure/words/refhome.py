import numpy as np
rng=np.random.default_rng(3)
T=np.load('tog/T.npy',mmap_mode='r'); z=np.load('laser/all.npz'); w=z['s_population'].astype(float)
la=z['s_latitude_e7']/1e7; lo=z['s_longitude_e7']/1e7
live=np.flatnonzero(w>0); s=rng.choice(live,60000,replace=False); s.sort()
t=np.array(T[:,s]); ok=(np.isfinite(t)&(t<1440)); good=np.flatnonzero(ok.mean(1)>.9); print('goals',len(good), 'with >90% reached')
if len(good)<10: good=np.flatnonzero(ok.mean(1)>.5); print('relaxed',len(good))
P=w[s]/w[s].sum(); x=lo[s]*np.cos(np.radians(51))*111.3; y=la[s]*111.3
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440,1e9])
STOPS=list(range(1,61))+list(range(65,181,5))+list(range(195,361,15))+list(range(420,1441,60))
for k in (1,2,3,4):
  hm=[];a=[];fine=[];same=[];near=[];cols=[];gain=[]
  for _ in range(400):
    g=rng.choice(good,k,replace=False); v=t[g].mean(0); fin=ok[g].all(0)
    h=rng.choice(len(s),p=P)
    if not fin[h]: continue
    d=np.hypot(x-x[h],y-y[h]); N=(d<30)&fin        # places one could move to near the present home
    if N.sum()<30: continue
    p=P*N/ (P*N).sum(); better=v<v[h]-5
    band=np.searchsorted(B,v,side='right'); same_band=band==band[h]
    hm.append(v[h]); a.append(p[better].sum()); cols.append(len(np.unique(band[N][p[N]>0])))
    q=p[better].sum()
    if q>0: same.append(p[better&same_band].sum()/q)
    m=(~better)&(v<=B[band[h]]); near.append(p[m].sum())       # slider at the colour border above home: shown but no better
    st=next(q for q in STOPS if q>=v[h]); fine.append(p[(~better)&(v<=st)].sum())
    lower=better&(v>(B[band[h]-1] if band[h] else 0)); gain.append(p[lower].sum()/q if q>0 else np.nan)
  print(k,'home minutes median',np.median(hm),'n',len(a),'better by 5+ within 30 km: median %.0f%%, <5%% of people in %.0f%% of cases'%(100*np.median(a),100*np.mean(np.array(a)<.05)),'| better ones wearing the same colour: median %.0f%% mean %.0f%%'%(100*np.median(same),100*np.mean(same)),'| slider at border above: shown though not better, median %.0f%%'%(100*np.median(near)),'| slider at the home time: median %.0f%%'%(100*np.median(fine)),'| colours in 30 km',np.median(cols))
