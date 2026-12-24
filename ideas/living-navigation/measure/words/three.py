"""Going round in circles between three candidate places: how much is really at stake? Groups of 2 to 5 of 35 goals; three candidates drawn by residents from the best colour (average), at least 5 km apart. Reads all.npz, T.npy."""
import numpy as np
z=np.load('../laser/all.npz'); pop=z['s_population'].astype(float); n=z['s_n']; L=np.flatnonzero((pop>=20)&(n>0)); x=z['s_longitude_e7'][L]/1e7*70.05; y=z['s_latitude_e7'][L]/1e7*111.2; w=pop[L]; Ta=np.load('T.npy',mmap_mode='r'); r=np.random.default_rng(6)
T=np.stack([np.asarray(Ta[c])[L] for c in range(80)]).astype('f4'); good=[c for c in range(80) if (T[c,::50]<1e8).mean()>.5]; at=T.argmin(1); E=np.hypot(x[at][:,None]-x[at],y[at][:,None]-y[at]); B=np.array([0,15,30,40,50,60,90,120,180,240,300,360,480,720,1080])
def run(k,near):
    O=[]
    while len(O)<400:
        if near: c=r.integers(80); q=np.flatnonzero((E[c]>12)&(E[c]<60)); g=[c]+list(r.choice(q,k-1,replace=False)) if len(q)>=k-1 else None
        else: g=list(r.choice(good,k,replace=False))
        if g is None: continue
        t=T[g]; m=t.mean(0); lo=m.min(); b=np.searchsorted(B,lo,'right'); c=np.flatnonzero((m>=B[b-1])&(m<B[b]))
        if lo>1000 or len(c)<50: continue
        p=w[c]/w[c].sum()
        for _ in range(30):
            a=r.choice(c,3,p=p)
            if min(np.hypot(x[a[i]]-x[a[j]],y[a[i]]-y[a[j]]) for i,j in ((0,1),(0,2),(1,2)))>5: break
        else: continue
        v=m[a]; o=a[np.argsort(v)]; u=t[:,o]; d=u[:,1]-u[:,0]; O.append((np.sort(v)[1]-v.min(),v.max()-v.min(),v.mean()-v.min(),abs(d).max(),(d<-5).any(),(u.max(1)-u.min(1)).max()))
    O=np.array(O); q=lambda i,p:np.percentile(O[:,i],p)
    print(f"{k} {'near' if near else 'country'}: average best-second half {q(0,50):.0f} (p90 {q(0,90):.0f}), under 5 min {100*(O[:,0]<5).mean():.0f}% | best-worst {q(1,50):.0f} ({q(1,90):.0f}) | drawing lots costs {O[:,2].mean():.0f} | but for one person between best and second {q(3,50):.0f} ({q(3,90):.0f}) | somebody >5 better at the second {100*O[:,4].mean():.0f}%")
    k5=O[O[:,0]<5]; print(f"     of the ties under 5 min: largest difference for one person half {np.median(k5[:,3]):.0f}, over 15 min in {100*(k5[:,3]>15).mean():.0f}%")
for a in ((2,1),(3,1),(2,0),(3,0),(5,0)): run(*a)
