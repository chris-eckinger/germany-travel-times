from labels import *
first=NA+NT; R,have=rows(); O=overall(R); K=256; A=O[NT:NT+K]; D=A[:,:K]; tv=np.arange(NT); rng=np.random.default_rng(7)
q=np.sort(rng.choice(np.arange(first,C),12000,False)); T=O[tv][:,q]; W=np.stack([km(sla[i],slo[i],la[q],lo[q]) for i in tv]).astype(np.float32)*16.625
G,t=fit(A[:,q],D,2); Gp,tp=fit(A[:,NA+tv],D.T,2); E=estimate(Gp,tp,G,t,D,W)
def group(n,near):
    if not near: return rng.choice(NT,n,False)
    while True:
        c=rng.integers(NT); d=np.where(km(sla[c],slo[c],sla[:NT],slo[:NT])<near)[0]
        if len(d)>=n: return rng.choice(d,n,False)
for n in (2,3,5):
  for near in (None,120):
    r=[];m=[]
    for _ in range(300):
        g=group(n,near); x=T[g].mean(0); e=E[g].mean(0); r.append((x[np.argmin(e)]-x.min(), x[np.argsort(e)[:20]].min()-x.min()))
        mx=T[g].max(0); s=(T[g].astype(float)**2).mean(0); i,j,k=np.argmin(x),np.argmin(s),np.argmin(mx); m.append((x[j]-x[i],x[k]-x[i],mx[i]-mx[k],mx[j]-mx[k]))
    r=np.array(r);m=np.array(m)
    print(f'{n} places near={near}: best cell of the estimate is {np.median(r[:,0]):.0f} min (mean {r[:,0].mean():.0f}, 90% {np.quantile(r[:,0],.9):.0f}) worse than the true best; best of its first 20: {r[:,1].mean():.0f} | average costs: square +{m[:,0].mean():.1f}, longest +{m[:,1].mean():.1f}; longest trip above best: average {m[:,2].mean():.0f}, square {m[:,3].mean():.0f}')
