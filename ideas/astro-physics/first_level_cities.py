"""Idea 45, real cities: python3 first_level_cities.py OUT [OUT ...], after first_level_hours.py's program with 96 random places and EXTRA=<file with the stop numbers of 96 towns to learn from, then the cities to judge>. Slow: about 3 minutes per case."""
import sys; names=sys.argv[1:]
import numpy as np, json
from math import erf
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1439.9]); step=lambda v:np.searchsorted(B,v,'left'); E=np.r_[-1e9,B,1e9]
phi=np.vectorize(lambda x:.5*(1+erf(x/2**.5)))
X=np.linspace(-6,6,2401); PH=phi(X); ph=lambda x:np.interp(x,X,PH)
def fit(T,N,far,sizes,J):
    out={}
    for size in sizes:
        L=np.arange(size); est=np.empty((len(J),T.shape[1]),'f4'); sd=np.empty(T.shape[1],'f4'); NL=np.minimum(N[L],1440)
        for a in range(0,T.shape[1],200):
            t=T[L][:,a:a+200]; w=(far[L][:,a:a+200]&(t<1439)).astype('f4'); n=np.maximum(w.sum(0),1); m=(w*t).sum(0)/n; s1=w.T@NL/n[:,None]; ex=m[:,None]-s1; var=((w*t*t).sum(0)/n)[:,None]-2*((w*t).T@NL/n[:,None])+w.T@(NL**2)/n[:,None]-ex**2
            o=var.argmin(1); r=np.arange(len(o)); est[:,a:a+200]=N[J][:,o]+ex[r,o][None]; sd[a:a+200]=np.sqrt(np.maximum(var[r,o],1))
        out[size]=(est,sd)
    return out
W=np.array([.1]*4+[1/30]*6+[.1]*4,'f4')
for name in names:
    j=json.load(open(name+'.json')); P=len(j['places']); TH=np.fromfile(name+'.truth','<u2').reshape(P,-1,14).astype('f4'); NH=np.fromfile(name+'.near','<u2').reshape(P,-1,14); rt=np.array(j['regJudge']); rp=np.array(j['regPlace']); T=TH@W; N=np.stack([NH[i].astype('f4')@W for i in range(P)])
    c=(N<1439).mean(0)>.7; N,NH=N[:,c],NH[:,c]; use=(T<1439).mean(0)>.5; T,TH,rt=T[:,use],TH[:,use],rt[use]; far=rt[None]!=rp[:,None]; J=np.arange(192,P); t=T[J]
    for lab,L in (('learnt from 96 random stops',np.arange(96)),('from 96 towns',np.arange(96,192))):
        print(lab); e=np.full(t.shape,1440.,'f4')
        for s in range(T.shape[1]):
            l=L[far[L,s]&(T[L,s]<1439)]; best=(1e18,)
            if len(l)<8: continue
            v=(T[l,s][:,None]-N[l]).var(0)
            for o in np.argpartition(v,12)[:12]:
                n=NH[l,o].astype('f4'); m=(n<1440)&(TH[l,s]<1440); x=(TH[l,s]-n)[m].mean(); r=T[l,s]-np.clip(n+x*(n<1440),0,1440)@W
                if (r**2).mean()<best[0]: best=((r**2).mean(),o,x)
            n=NH[J,best[1]].astype('f4'); e[:,s]=np.clip(n+best[2]*(n<1440),0,1440)@W
        w=np.where(far[J],e,t); hit=step(w)==step(t); one=hit.mean(1); rng=np.random.default_rng(2)
        print(name,'single city: %.1f%% right, worst %.0f%%, outside own region %.1f%%'%(100*one.mean(),100*one.min(),100*(step(e)==step(t))[far[J]].mean()))
        for K in (4,8,20,47):
            h=[(step(w[g].mean(0))==step(t[g].mean(0))).mean() for g in ([rng.choice(47,K,replace=False) for _ in range(1 if K==47 else 40)])]; print('  %d cities: %.1f%%, worst list %.1f%%'%(K,100*np.mean(h),100*min(h)))
    