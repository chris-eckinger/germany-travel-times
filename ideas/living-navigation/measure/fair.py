# average, squared average, "Fair to all" (average x (1 + Gini)) and longest trip on the same groups
from lib import *
first=NA+NT; R,_=rows(); O=overall(R); rng=np.random.default_rng(7); q=np.sort(rng.choice(np.arange(first,C),12000,False)); T=O[:NT][:,q].astype(float)
def group(n,near):
    if not near: return rng.choice(NT,n,False)
    while True:
        c=rng.integers(NT); d=np.where(km(sla[c],slo[c],sla[:NT],slo[:NT])<near)[0]
        if len(d)>=n: return rng.choice(d,n,False)
def fair(x):                      # = the trips in order, weighted 1, 3, 5, ... / n^2 (equal weights of the places)
    s=np.sort(x,0); n=len(x); return ((2*np.arange(1,n+1)-1)[:,None]*s).sum(0)/n**2
for n in (2,3,5,10):
  for near in (None,120):
    m=[];rho=[];lo_=[]
    for _ in range(300):
        x=T[group(n,near)]; a=x.mean(0); s=np.sqrt((x**2).mean(0)); f=fair(x); mx=x.max(0); k=[np.argmin(v) for v in (a,s,f,mx)]
        m.append([(a[i]-a.min(),mx[i]-mx.min(),x[:,i].max()-x[:,i].min()) for i in k]); rho.append(km(la[q[k[1]]],lo[q[k[1]]],la[q[k[2]]],lo[q[k[2]]]))
        lo_.append((step(s)==step(f)).mean())
    m=np.array(m).mean(0)
    print(f'{n:2d} near={near}: '+' | '.join(f'{name} avg +{m[i,0]:.0f} longest +{m[i,1]:.0f} spread {m[i,2]:.0f}' for i,name in enumerate(('average','square','fair','longest')))+f' | square and fair: best cells {np.median(rho):.0f} km apart, same colour {100*np.mean(lo_):.0f}%')
