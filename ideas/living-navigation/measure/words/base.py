"""Holiday with k day trips: hours on the way from one fixed base (there and back each day) against moving on from town to town, and against two bases. Daytime averages Mon-Thu; reads all.npz, T.npy."""
import numpy as np, itertools
z=np.load('../laser/all.npz'); pop=z['s_population'].astype(float); n=z['s_n']; L=np.flatnonzero((pop>=20)&(n>0)); x=z['s_longitude_e7'][L]/1e7*70.05; y=z['s_latitude_e7'][L]/1e7*111.2; Ta=np.load('T.npy',mmap_mode='r'); r=np.random.default_rng(6)
T=np.stack([np.asarray(Ta[c])[L] for c in range(80)]).astype('f4'); at=T.argmin(1); D=T[:,at].copy(); D=(D+D.T)/2; np.fill_diagonal(D,0); X,Y=x[at],y[at]; E=np.hypot(X[:,None]-X,Y[:,None]-Y)
sub=np.arange(0,len(L),7); Ts=T[:,sub]
for R in (60,120,250):
  for k in (3,4,5):
    O=[]
    for _ in range(4000):
        c=r.integers(80); near=np.flatnonzero((E[c]<R)); 
        if len(near)<k: continue
        g=r.choice(near,k,replace=False)
        if min(E[a,b] for a,b in itertools.combinations(g,2))<12 or D[np.ix_(g,g)].max()>2000: continue
        one=2*Ts[g].sum(0).min(); town=2*D[:,g].sum(1)[g].min()           # best tile anywhere; best of the goals themselves
        tour=min(sum(D[a,b] for a,b in zip((g[0],)+p,p+(g[0],))) for p in itertools.permutations(g[1:]))
        path=min(sum(D[a,b] for a,b in zip(p,p[1:])) for p in itertools.permutations(g)); O.append((one,town,tour,path))
        if len(O)==150: break
    O=np.array(O)
    if len(O)>10: print(f'within {R} km, {k} places ({len(O)}): best base {np.median(O[:,0])/60:.1f} h, living in one of them {np.median(O[:,1])/60:.1f}, moving on {np.median(O[:,3])/60:.1f} (one end to the other), saved {np.median(O[:,1]-O[:,3])/60:.1f} h; best base beats living in one of them by {np.median(O[:,1]-O[:,0]):.0f} min; own town best in {100*(O[:,0]>=O[:,1]-5).mean():.0f}%')
