# "about as long as to X": is there a well-known city at about the same time from the place, and does it say something distance does not?
from lib import *
pop=np.fromfile(S+'/colpop.i32',np.int32); R,_=rows(); O=overall(R); first=NA+NT; big=np.arange(512)
P=np.array([pop[first:][km(la[b],lo[b],la[first:],lo[first:])<8].sum() for b in big]); ch=[]
for b in np.argsort(-P):
    if all(km(la[b],lo[b],la[c],lo[c])>25 for c in ch): ch.append(b)
rng=np.random.default_rng(2); q=first+rng.choice(C-first,3000,False,p=pop[first:]/pop[first:].sum()); T=O[:NT][:,q]
print('residents within 8 km of city no. 20, 40, 80:',[int(P[ch[i-1]]) for i in (20,40,80)])
for n in (20,40,80):
    X=O[:NT][:,ch[:n]]
    for tol in (.05,.1):
        ok=np.stack([(np.abs(X[i][:,None]-T[i])<=tol*T[i]).any(0) for i in range(NT)])
        print(f'{n} cities, within {tol:.0%}:',' '.join(f'{l} {100*ok[(T>=a)&(T<b)].mean():.0f}%' for l,a,b in (('<1h',0,60),('1-2h',60,120),('2-4h',120,240),('4-6h',240,360),('6-10h',360,600),('>10h',600,1439))))
# surprise: rank correlation of time and distance to the 40 cities, and share of pairs of cities where the farther is quicker
X=O[:NT][:,ch[:40]]; d=np.stack([km(sla[i],slo[i],la[ch[:40]],lo[ch[:40]]) for i in range(NT)]); a,b=np.triu_indices(40,1)
print('pairs of cities where the farther one is quicker:',f'{100*((X[:,a]-X[:,b])*(d[:,a]-d[:,b])<0).mean():.0f}%')
