"""look.py <output files ...>: the numbers of ideas/genetics-search.md, "Town or street?"."""
import sys,numpy as np
from scipy.spatial import cKDTree
rng=np.random.default_rng(1);BORDERS=[30,60,120,360];P=[]
for f in sys.argv[1:]:
    b=open(f,'rb').read();at=0
    while at<len(b): n,p=np.frombuffer(b,'<i4',2,at);P.append(np.frombuffer(b,'<f4',4*n,at+8).reshape(n,4).astype(float));at+=8+16*n
print(len(P),'places, tiles per place',int(np.median([len(x) for x in P])))
R=[(0,1),(1,2),(2,5),(5,10),(10,20),(20,40)];D={r:[] for r in R};E={r:[] for r in R};F=[];M=[]
for x in P:
    la,lo,w,t=x.T;c=np.cos(np.radians(la.mean()));xy=np.c_[(la-la.mean())*111.2,(lo-lo.mean())*111.2*c];n=len(x);q=w/w.sum();tree=cKDTree(xy)
    a=rng.choice(n,3000,p=q)
    for r in R:                                   # two residents this far apart
        for i in a[:600]:
            near=np.array(tree.query_ball_point(xy[i],r[1]));d=np.hypot(*(xy[near]-xy[i]).T);near=near[(d>=r[0])&(near!=i)]
            if len(near): j=rng.choice(near,p=w[near]/w[near].sum());D[r].append(abs(t[i]-t[j]));E[r].append(np.searchsorted(BORDERS,t[i])!=np.searchsorted(BORDERS,t[j]))
    m=(q*t).sum();all_=(q*(t-m)**2).sum();row=[]
    for side in (2,5,10,20):                      # share of all differences that lies between squares of this side
        key=np.unique((np.floor(xy/side)).astype(int),axis=0,return_inverse=True)[1].ravel();s=np.bincount(key,q);g=np.bincount(key,q*t)/s;row.append((s*(g-m)**2).sum()/all_)
    F.append(row)
    for i in a[:300]:                             # the quickest of the inhabited tiles around that are not nearer to the place
        home=xy[i];goal=xy[t.argmin()];d0=np.hypot(*(home-goal));out=[t[i]]
        for r in (1,2,5):
            near=np.array(tree.query_ball_point(home,r));near=near[(np.hypot(*(xy[near]-goal).T)>=d0-.2)&(w[near]>=50)];out.append(t[near].min() if len(near) else t[i])
        M.append(out)
for r in R: d=np.array(D[r]);print(f'two residents {r[0]:2d} to {r[1]:2d} km apart: differ by middle {np.median(d):5.1f}, 1 in 4 over {np.quantile(d,.75):5.1f}, 1 in 10 over {np.quantile(d,.9):5.1f} min; other of the 5 colour ranges {np.mean(E[r]):.0%}')
print('share of the differences between squares of 2, 5, 10, 20 km:',' '.join(f'{v:.0%}' for v in np.median(F,0)),'| tenth lowest',' '.join(f'{v:.0%}' for v in np.quantile(F,.1,0)))
M=np.array(M)
for k,r in enumerate((1,2,5),1): g=M[:,0]-np.minimum(M[:,k],M[:,0]);print(f'moving at most {r} km without getting nearer: saves middle {np.median(g):.1f}, 1 in 4 over {np.quantile(g,.75):.1f}, 1 in 10 over {np.quantile(g,.9):.1f} min')
