# lists of 8 places: how right is the picture after 1, 2, 4 places; by order, and with an estimate standing in for the rest
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from labels import *
pop=np.fromfile(S+'/colpop.i32',np.int32); R,have=rows(); O=overall(R); rng=np.random.default_rng(2); first=NA+NT
q=first+np.sort(rng.choice(C-first,4000,False,p=pop[first:]/pop[first:].sum())); tv=np.arange(NT); true=O[tv][:,q]
K=int(sys.argv[1]) if len(sys.argv)>1 else 256; A=O[NT:NT+K]; D=A[:,:K]; G,t=fit(A[:,q],D,3); Gp,tp=fit(A[:,NA+tv],D.T,3)
W=np.stack([km(sla[i],slo[i],la[q],lo[q]) for i in tv]).astype(np.float32)*1.33/4.8*60; est=estimate(Gp,tp,G,t,D,W)
def err(a,b): return np.array([np.median(np.abs(a-b)),(step(a)==step(b)).mean(),(np.abs(step(a)-step(b))<=1).mean()])
out={}
for n in (3,8):
  for _ in range(150):
    g=rng.choice(NT,n,False); T=true[g]; f=T.mean(0); la0,lo0=sla[g].mean(),slo[g].mean(); d=km(sla[g],slo[g],la0,lo0)
    orders={'middle first':np.argsort(d),'random':np.arange(n),'far first':np.argsort(-d)}
    out.setdefault((n,0,'estimate only'),[]).append(err(est[g].mean(0),f))
    for k in {1,2,n//2}:
        for name,o in orders.items():
            out.setdefault((n,k,name),[]).append(err(T[o[:k]].mean(0),f))
        o=orders['middle first']; out.setdefault((n,k,'middle first + estimate of the rest'),[]).append(err((T[o[:k]].sum(0)+est[g][o[k:]].sum(0))/n,f))
for key in sorted(out): v=np.mean(out[key],0); print(f'{key[0]} places, {key[1]} done, {key[2]:36s} median error {v[0]:5.1f} min, same step {v[1]:.0%}, within one {v[2]:.0%}')
