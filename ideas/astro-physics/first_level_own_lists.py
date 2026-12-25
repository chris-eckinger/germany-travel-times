"""Idea 47, lists: python3 first_level_own_lists.py OUT [OUT ...]: only the own regions are taken from the search of the region alone, uncorrected; everything else exact."""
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
    j=json.load(open(name+'.json')); P=len(j['places']); T=np.fromfile(name+'.truth','<u2').reshape(P,-1,14)@W; O=np.fromfile(name+'.one','<u2').reshape(P,-1,14)@W; rt=np.array(j['regJudge']); rp=np.array(j['regPlace'])
    J=np.arange(P-(49 if 'trigf' in name else 96),P); use=(T<1439).mean(0)>.5; t=T[J][:,use]; o=O[J][:,use]; own=rt[use][None]==rp[J][:,None]; w=np.where(own,o,t); rng=np.random.default_rng(1)
    print(name[4:],'share of pairs in the own region %.1f%%'%(100*own.mean()),*('| %d places: %.2f%% right (worst list %.1f)'%(K,100*np.mean(q),100*min(q)) for K in (1,8,20,47) for q in [[(step(w[g].mean(0))==step(t[g].mean(0))).mean() for g in [rng.choice(len(J),K,replace=False) for _ in range(40)]]]))
