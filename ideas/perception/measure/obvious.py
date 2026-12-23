# The obvious meeting place against the best one.  python3 obvious.py <numbers of prepare.py>
import numpy as np, sys; P=sys.argv[1]
names=open(P+'/order').read().split()[:18]; la,lo=np.load(P+'/lat.npy'),np.load(P+'/lon.npy'); T=np.fromfile(P+'/times.f32',np.float32).reshape(-1,len(la))[:18]; home=T.argmin(1)
km=lambda a,b,c,d: np.hypot((a-c)*111.2,(b-d)*70); r=np.random.default_rng(1)
for n in (2,3,4,5):
    seen=set(); rows=[]
    while len(rows)<(153 if n==2 else 200):
        g=tuple(sorted(r.choice(18,n,False)))
        if g in seen: continue
        seen.add(g); X=T[list(g)]; m=X.mean(0); best=m.argmin(); c=(la[home[list(g)]].mean(),lo[home[list(g)]].mean())
        mid=km(la,lo,*c).argmin(); d=km(la,lo,*c); town=np.flatnonzero(d<=d.min()+25); town=town[m[town].argmin()]; near=km(la[home],lo[home],*c).argmin(); own=min(m[home[i]] for i in g)
        far=km(la,lo,la[best],lo[best])>60; second=m[far].min()-m[best]
        rows.append((m[best],m[mid]-m[best],m[home[near]]-m[best],own-m[best],second,km(la[best],lo[best],*c),m[home].min()-m[best],m[town]-m[best]))
    x=np.array(rows); q=lambda v:'%4.0f (%.0f to %.0f)'%tuple(np.percentile(v,(50,10,90)))
    print(f'{n} people, {len(x)} groups, best average {np.median(x[:,0]):.0f} min | extra minutes, middle (8 of 10 lie between): exact middle {q(x[:,1])} | best tile around the middle (25 km) {q(x[:,7])} | listed city nearest the middle {q(x[:,2])} | best of the homes {q(x[:,3])} | best of the 18 cities {q(x[:,6])}')
    print(f'    another area over 60 km away: {q(x[:,4])} min more; at most 5 more in {100*np.mean(x[:,4]<=5):.0f}%, at most 10 in {100*np.mean(x[:,4]<=10):.0f}% | best place lies {q(x[:,5])} km from the middle')
