"""Two questions on rounds of several stops, daytime averages Mon-Thu. 1: how much longer is the round one would draw by eye on the map than the quickest one? 2: best home for three stops: average of three single trips, against one round through all three. Reads all.npz, T.npy."""
import numpy as np, itertools
z=np.load('../laser/all.npz'); pop=z['s_population'].astype(float); n=z['s_n']; L=np.flatnonzero((pop>=20)&(n>0)); x=z['s_longitude_e7'][L]/1e7*70.05; y=z['s_latitude_e7'][L]/1e7*111.2; w=pop[L]; Ta=np.load('T.npy',mmap_mode='r'); r=np.random.default_rng(6)
T=np.stack([np.asarray(Ta[c])[L] for c in range(80)]).astype('f4'); at=T.argmin(1); D=T[:,at].copy(); np.fill_diagonal(D,0); D=(D+D.T)/2; E=np.hypot(x[at][:,None]-x[at],y[at][:,None]-y[at]); good=[c for c in range(80) if (T[c,::50]<1e8).mean()>.5]
def tour(M,g,back=True):
    best=(1e18,None)
    for p in itertools.permutations(g[1:]):
        if back and p[0]>p[-1]: continue
        o=(g[0],)+p; l=sum(M[a,b] for a,b in zip(o,o[1:]))+(M[o[-1],o[0]] if back else 0)
        if l<best[0]: best=(l,o)
    return best
def nn(M,g):
    o=[g[0]]; q=set(g[1:])
    while q: b=min(q,key=lambda k:M[o[-1],k]); o.append(b); q.remove(b)
    return o
ln=lambda o:sum(D[a,b] for a,b in zip(o,o[1:]))+D[o[-1],o[0]]
for k in (4,5,6,7):
    R=[]
    for _ in range(300 if k<7 else 100):
        g=list(r.choice(good,k,replace=False))
        if D[np.ix_(g,g)].max()>1e5 or min(E[a,b] for a,b in itertools.combinations(g,2))<30: continue
        b=tour(D,g); e=ln(tour(E,g)[1]); q=ln(nn(E,g)); s=ln(g); R.append((b[0],e,q,s))
    R=np.array(R); print(f'{k} cities ({len(R)}): best {np.median(R[:,0])/60:.1f} h; by eye same or within 1 min {100*(R[:,1]<R[:,0]+1).mean():.0f}%, longer by mean {np.mean(R[:,1]/R[:,0]-1)*100:.1f}%, p90 {np.percentile(R[:,1]/R[:,0]-1,90)*100:.0f}% ({np.percentile(R[:,1]-R[:,0],90):.0f} min); always the nearest next {np.mean(R[:,2]/R[:,0]-1)*100:.0f}%; as entered {np.mean(R[:,3]/R[:,0]-1)*100:.0f}%')
O=[]
tr=[g for g in itertools.combinations(range(80),3) if max(E[a,b] for a,b in itertools.combinations(g,2))<45 and min(E[a,b] for a,b in itertools.combinations(g,2))>4 and D[np.ix_(g,g)].max()<1e4]; print(len(tr),'triples within 45 km'); r.shuffle(tr)
for g in tr[:400]:
    c=x[at[list(g)]].mean(),y[at[list(g)]].mean(); m=np.flatnonzero((abs(x-c[0])<45)&(abs(y-c[1])<45)); t=T[list(g)][:,m]; ok=(t<1e5).all(0); m,t=m[ok],t[:,ok]; q=w[m]
    single=2*t.sum(0); loops=[t[a]+D[g[a],g[b]]+D[g[b],g[c3]]+t[c3] for a,b,c3 in ((0,1,2),(0,2,1),(1,0,2))]; lp=np.min(loops,0)
    k=lambda v:np.argsort(v)[:max(20,len(v)//100)]                             # the best hundredth of the tiles
    A,B=k(single),k(lp); ia,ib=single.argmin(),lp.argmin(); O.append((np.isin(A,B).mean(),lp[ia]-lp[ib],np.hypot(x[m[ia]]-x[m[ib]],y[m[ia]]-y[m[ib]]),np.median(single/lp),np.corrcoef(np.argsort(np.argsort(single)),np.argsort(np.argsort(lp)))[0,1],lp[A].mean()-lp[B].mean(),lp[ib],single[ib]))
O=np.array(O); print('home for three stops: best areas shared',np.median(O[:,0]).round(2),'| round longer at the average-best home: median %.0f p90 %.0f min'%(np.median(O[:,1]),np.percentile(O[:,1],90)),'| best areas: round longer by %.0f, p90 %.0f'%(np.median(O[:,5]),np.percentile(O[:,5],90)),'| km apart median %.0f'%np.median(O[:,2]),'| single trips / round %.2f'%np.median(O[:,3]),'| rank corr %.2f'%np.median(O[:,4]),'| round %.0f single %.0f'%(np.median(O[:,6]),np.median(O[:,7])))
