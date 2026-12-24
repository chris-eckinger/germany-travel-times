# fast.py WORK : has Germany a "fast direction", as rocks have? Minutes between places against the direction, after taking out distance, start and goal (time term method). The same with a shuffled direction as a check
import sys,numpy as np
S=sys.argv[1];rng=np.random.default_rng(3);m=np.load(S+'/upd/four/rep/m.npz',allow_pickle=True);nA=int(m['nA']);ll=m['ll'][:nA].astype(float);nm=m['names'][:nA].astype(str);xy=np.c_[ll[:,1]*71.5,ll[:,0]*110.57]
W=np.load(S+'/obs/whose.npz');G=W['G'];o=np.fromfile(S+'/obs/orig2','<i4');inG=lambda i:(np.hypot(*(xy[i][:,None]-xy[G][None]).transpose(2,0,1)).min(1)<45)
use=np.flatnonzero(inG(o));c=rng.choice(nA,12000,False);c=c[inG(c)]
# goals spread evenly: at most one per 25 km square, plus the main stations
_,f=np.unique((xy[c]//25).astype(int),axis=0,return_index=True);R=c[f]
def table(goal):
    T=np.array([np.array(np.memmap(S+f'/obs/oc_{k%4}','<f4','r').reshape(-1,nA,2)[k//4][goal,0]) for k in use]);T[T<=0]=np.nan;return T
def fit(T,goal,lab,lo=40,hi=900,sel=None):
    d=xy[goal][None]-xy[o[use]][:,None];D=np.hypot(d[...,0],d[...,1]);a=np.arctan2(d[...,1],d[...,0]);ok=np.isfinite(T)&(D>lo)&(D<hi)&(T<1000)
    if sel is not None: ok&=sel(d,D)
    i,j=np.nonzero(ok);y=np.log(T[ok]);b=(D[ok]//15).astype(int);C=np.c_[np.cos(2*a[ok]),np.sin(2*a[ok])]
    def solve(C):
        r=y-y.mean();u=np.zeros(len(use));v=np.zeros(len(goal));q=np.zeros(b.max()+1);co=np.zeros(2);av=lambda z,k,n:np.bincount(k,z,n)/np.maximum(np.bincount(k,minlength=n),1)
        X=C.copy();Z=np.c_[r,X]
        for _ in range(60):
            for k,n in ((b,len(q)),(i,len(u)),(j,len(v))): Z=Z-np.array([av(Z[:,s],k,n)[k] for s in range(3)]).T
        co=np.linalg.lstsq(Z[:,1:],Z[:,0],rcond=None)[0];return co,Z
    co,Z=solve(C);amp=np.hypot(*co);slow=np.degrees(np.arctan2(co[1],co[0]))/2;fast=(90-(slow+90))%180# compass bearing of the quickest direction
    boot=[]
    for _ in range(200): w=np.bincount(rng.integers(0,len(use),len(use)),minlength=len(use))[i]**.5;boot.append(np.linalg.lstsq(Z[:,1:]*w[:,None],Z[:,0]*w,rcond=None)[0])
    boot=np.array(boot);h=np.hypot(*boot.T);left=1-((Z[:,0]-Z[:,1:]@co)**2).sum()/(Z[:,0]**2).sum()
    print(f'{lab:34} pairs {len(y):6d} quickest towards {fast:4.0f}° | slowest against quickest {np.expm1(2*amp):.1%} (places redrawn {np.expm1(2*np.quantile(h,.05)):.1%} to {np.expm1(2*np.quantile(h,.95)):.1%}) | share of what is left explained {left:.1%} scatter {Z[:,0].std():.3f}')
    return Z,a[ok],D[ok],i,j,co
print('places',len(use),'goals',len(R),len(G));TR,TG=table(R),table(G)
for T,g,n in ((TR,R,'any stop'),(TG,G,'main stations')):
    r=fit(T,g,n+', all');[fit(T,g,f'{n}, {x} to {y} km',x,y) for x,y in ((40,150),(150,300),(300,900))]
    Z,a,D=r[:3];be=(90-np.degrees(a))%180;print('  by bearing (22.5° steps, centre 0,22.5..): time against usual',{float(k*22.5):round(float(np.expm1(Z[(((be+11.25)%180)//22.5)==k,0].mean())),3) for k in range(8)})
np.savez(S+'/obs/fast.npz',TR=TR,R=R,TG=TG,G=G,o=o[use])
