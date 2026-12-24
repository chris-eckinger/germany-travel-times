"""In which order should the parts of the map be worked out for a whole list? Share of the best area (best 5% of tiles) that is exact after a share of the parts. Reads all.npz, T.npy."""
import numpy as np
z=np.load('../laser/all.npz'); pop=z['s_population'].astype(float); n=z['s_n']; L=np.flatnonzero((pop>=20)&(n>0)); x=z['s_longitude_e7'][L]/1e7*70.05; y=z['s_latitude_e7'][L]/1e7*111.2; Ta=np.load('T.npy',mmap_mode='r'); r=np.random.default_rng(8)
sub=np.sort(r.choice(len(L),30000,replace=False)); X=np.c_[x[sub],y[sub]]; rows=[]; P=[]
for c in range(80):
    t=np.asarray(Ta[c])[L]; a=t.argmin(); t=t[sub].astype('f4'); ok=np.isfinite(t)&(t<2000)
    if ok.mean()>.5: rows.append(np.where(ok,t,np.nan)); P.append((x[a],y[a]))
T=np.stack(rows); P=np.array(P); kn=[0,5,10,20,50,100,200,400,900]; md=[5,29,47,72,124,173,259,405,805]
F=np.interp(np.hypot(X[:,0]-P[:,None,0],X[:,1]-P[:,None,1]),kn,md)
S=50; cell=(X[:,0]//S).astype(int)*1000+(X[:,1]//S).astype(int); u,inv=np.unique(cell,return_inverse=True); C=np.stack([np.bincount(inv,X[:,i])/np.bincount(inv) for i in (0,1)],1); box=(X.min(0)+X.max(0))/2; print(len(P),'goals',len(u),'parts of 50 km')
for what,radius in (('anywhere',9999),('within 150 km',150),('within 60 km',60)):
  for N in (1,2,3,5,8):
    R={}
    for _ in range(3000):
        c=r.integers(len(P)); near=np.flatnonzero(np.hypot(*(P-P[c]).T)<radius)
        if len(near)<N: continue
        g=r.choice(near,N,replace=False); f=T[g].mean(0); ok=np.isfinite(f)
        if ok.mean()<.3: continue
        top=ok&(f<=np.nanquantile(f,.05)); hold=np.bincount(inv,top,len(u))/top.sum(); best=inv[np.nanargmin(f)]
        lo,hi=P[g].min(0),P[g].max(0); est=np.bincount(inv,F[g].mean(0),len(u))/np.bincount(inv); emin=np.full(len(u),1e9); np.minimum.at(emin,inv,F[g].mean(0))
        O={'middle of the whole map':np.hypot(*(C-box).T),'middle of the places':np.hypot(*(C-(lo+hi)/2).T),'nearest of the places':np.min([np.hypot(*(C-p).T) for p in P[g]],0),'best by distance':emin,'last place added':np.hypot(*(C-P[g[-1]]).T)}
        for k,v in O.items():
            o=np.argsort(v,kind='stable'); cu=np.cumsum(hold[o]); R.setdefault(k,[]).append((np.searchsorted(cu,.8)+1,np.flatnonzero(o==best)[0]+1))
        if len(R['best by distance'])==300: break
    if not R or len(R['best by distance'])<50: continue
    print(f'{N} places {what} ({len(R["best by distance"])}): parts until 80% of the best area is there (middle, 90%) / until the best tile is: '+'; '.join(f'{k} {np.median(np.array(v)[:,0]):.0f}, {np.quantile(np.array(v)[:,0],.9):.0f} / {np.median(np.array(v)[:,1]):.0f}, {np.quantile(np.array(v)[:,1],.9):.0f}' for k,v in R.items()))
