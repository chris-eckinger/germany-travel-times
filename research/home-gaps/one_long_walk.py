# Does a walk that stands in for a missing bus, at ONE home of three, move the group's best spot?  usage: pull.py <folder with s<i>.bin, spots.json>
import json,sys,numpy as np
O=sys.argv[1]; S=[(i,a,b) for i,(k,a,b) in enumerate(json.load(open(O+'/spots.json'))) if not k[-1].isdigit()]; rng=np.random.default_rng(5); f=lambda i:(lambda v:np.where(v==65535,99999.,v.astype(float))/10)(np.fromfile(f'{O}/s{i}.bin','<u2'))
la,lo=(np.fromfile(f'{O}/{n}.bin','<i4')/1e7 for n in ('lat','lon'))
gini=lambda t:np.abs(t[:,None]-t[None]).sum((0,1))/(2*len(t)**2*np.maximum(t.mean(0),.01))
A={'average':lambda t:t.mean(0),'longest trip':lambda t:t.max(0),'fair to all':lambda t:t.mean(0)*(1+gini(t))}
for extra in (30,60,120):
    R={k:[] for k in A}
    for _ in range(200):
        a=S[rng.integers(len(S))]; near=[x for x in S if x!=a and np.hypot((x[2]-a[2])*70,(x[1]-a[1])*110.6)<400]; g=[a]+[near[j] for j in rng.choice(len(near),2,replace=False)]
        true=np.stack([f(x[0]) for x in g]); shown=true.copy(); shown[0]+=extra
        # nearby spots are still reached straight on foot: 1.3 times the distance at 4.8 km/h
        shown[0]=np.maximum(true[0],np.minimum(shown[0],np.hypot((lo-g[0][2])*111.2*np.cos(np.radians(g[0][1])),(la-g[0][1])*111.2)*1.3/4.8*60))
        for k,v in A.items():
            b,c=v(true).argmin(),v(shown).argmin(); R[k].append((v(true)[c]-v(true)[b],true[0][c]-true[0][b],true[1:,c].mean()-true[1:,b].mean()))
    for k,r in R.items():
        r=np.array(r); q=lambda c:'/'.join(f'{x:.0f}' for x in np.quantile(r[:,c],(.1,.5,.9))); print(f'(lost 10 min or more: {100*np.mean(r[:,0]>=10):.0f}%) {extra:3} min too long, {k:12}: best spot differs {100*np.mean(r[:,1:].any(1)):.0f}% | group measure worse by {q(0)} | that person {q(1)} | the two others {q(2)} (10/50/90%)')
