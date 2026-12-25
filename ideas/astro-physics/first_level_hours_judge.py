"""Idea 44, hour by hour: python3 first_level_hours_judge.py OUT [OUT ...], after first_level_hours.py's program. Compares: extra time added to the average, one extra time added in every hour, one for each of 14 hours."""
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
    j=json.load(open(name+'.json')); P=len(j['places']); TH=np.fromfile(name+'.truth','<u2').reshape(P,-1,14).astype('f4'); NH=np.fromfile(name+'.near','<u2').reshape(P,-1,14); rt=np.array(j['regJudge']); rp=np.array(j['regPlace'])
    T=TH@W; N=np.stack([NH[i].astype('f4')@W for i in range(P)])
    ok=(T<1439).mean(1)>.3; use=(T<1439).mean(0)>.5; cols=(N<1439)[ok].mean(0)>.7; T,TH,rt=T[ok][:,use],TH[ok][:,use],rt[use]; N=N[ok][:,cols]; NH=NH[ok][:,cols]; rp=rp[ok]; P=len(T); far=rt[None]!=rp[:,None]; J=np.arange(P-96,P); L=np.arange(P-96); S=T.shape[1]; t=T[J]; f=far[J]&(t<1439)
    est={k:np.full((96,S),1440.,'f4') for k in 'ABC'}; sd={k:np.ones(S,'f4') for k in 'ABC'}
    for s in range(S):
        l=L[far[L,s]&(T[L,s]<1439)]
        if len(l)<8: continue
        d=T[l,s][:,None]-N[l]; v=d.var(0); o=v.argmin(); est['A'][:,s]=N[J,o]+d[:,o].mean(); sd['A'][s]=max(1,v[o]**.5)
        best={'B':(1e18,),'C':(1e18,)}
        for o in np.argpartition(v,12)[:12]:
            n=NH[l,o].astype('f4'); h=TH[l,s]; m=(n<1440)&(h<1440); q=np.where(m,h-n,0)
            if m.sum()<50: continue
            one=q.sum()/m.sum(); per=np.where(m.sum(0)>4,q.sum(0)/np.maximum(m.sum(0),1),one)
            for k,x in (('B',one),('C',per)):
                r=T[l,s]-np.clip(n+x*(n<1440),0,1440)@W; c=(r**2).mean()
                if c<best[k][0]: best[k]=(c,o,x)
        for k in 'BC':
            if len(best[k])>1: c,o,x=best[k]; n=NH[J,o].astype('f4'); est[k][:,s]=np.clip(n+x*(n<1440),0,1440)@W; sd[k][s]=max(1,c**.5)
    print(name)
    for k,lab in (('A','average'),('B','per hour, one extra'),('C','per hour, 14 extras')):
        e,z=est[k],sd[k]; hit=step(e)==step(t); b=step(e); sure=(ph((E[b+1]-e)/z)-ph((E[b]-e)/z))>.95; pw=lambda g:' '.join('%.0f'%(100*x) for x in np.sort([hit[i][g[i]].mean() for i in range(96) if g[i].sum()>100])[:4]); q=f&sure
        print('  %-20s right %.1f%% worst %s | error %.0f, %.0f | sure: %.0f%% shown, right %.1f%%, worst %s'%(lab,100*hit[f].mean(),pw(f),np.median(np.abs(e-t)[f]),np.quantile(np.abs(e-t)[f],.9),100*q.sum()/f.sum(),100*hit[q].mean(),pw(q)))
