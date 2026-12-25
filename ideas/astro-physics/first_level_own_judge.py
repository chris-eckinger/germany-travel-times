"""Idea 47: python3 first_level_own_judge.py OUT [OUT ...], after first_level_hours.py's program and first_level_own.py's. The place's own region from the search of the region alone (one), and corrected by the shared table where that is quicker by more than 1, 2 or 3 times the usual error (k1, k2, k3). OUT files of the list of cities have "trigf" in their name: 49 cities at the end, else the last 96 places are judged."""
import sys,os; names=sys.argv[1:]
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
    j=json.load(open(name+'.json')); assert json.load(open(name+'.onejson'))==j['places']; P=len(j['places']); TH=np.fromfile(name+'.truth','<u2').reshape(P,-1,14); O=np.fromfile(name+'.one','<u2').reshape(P,-1,14); NH=np.fromfile(name+'.near','<u2').reshape(P,-1,14); rt=np.array(j['regJudge']); rp=np.array(j['regPlace']); T=TH@W; N=np.stack([NH[i].astype('f4')@W for i in range(P)])
    c=(N<1439).mean(0)>.7; N,NH=N[:,c],NH[:,c]; judged=np.arange(P-49 if 'trigf' in name else 96,P); learn=np.arange(judged[0]); res={k:[] for k in('one','k1','k2','k3')}; tt=[]; who=[]
    for s in range(T.shape[1]):
        i=judged[(rp[judged]==rt[s])&(T[judged,s]<1439)]
        if not len(i): continue
        l=learn[(rp[learn]!=rt[s])&(T[learn,s]<1439)]; own=O[i,s].astype('f4'); tt.append(T[i,s]); who.append(i); res['one'].append(own@W); best=(1e18,)
        if len(l)>=8:
            v=(T[l,s][:,None]-N[l]).var(0)
            for o in np.argpartition(v,8)[:8]:
                n=NH[l,o].astype('f4'); h=TH[l,s].astype('f4'); m=(n<1440)&(h<1440)
                if m.sum()<50: continue
                x=(h-n)[m].mean(); q=((T[l,s]-np.clip(n+x*(n<1440),0,1440)@W)**2).mean()
                if q<best[0]: best=(q,o,x)
        for k,add in (('k1',1),('k2',2),('k3',3)):
            if len(best)>1: n=NH[i,best[1]].astype('f4'); y=np.clip(n+best[2]*(n<1440),0,1440); m=np.minimum(own,y); z=np.where(((own-m)@W>add*best[0]**.5)[:,None],m,own)
            else: z=own
            res[k].append(z@W)
    t=np.concatenate(tt); w=np.concatenate(who); b=step(t)
    print(name[4:],'pairs',len(t),*('| %s: right %.1f%% two off %.2f%% worst %s'%(k,100*(step(np.concatenate(v))==b).mean(),100*(abs(step(np.concatenate(v))-b)>1).mean(),' '.join('%.0f'%(100*q) for q in np.sort([(step(np.concatenate(v))==b)[w==p].mean() for p in np.unique(w) if (w==p).sum()>30])[:3])) for k,v in res.items()))
