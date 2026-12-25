"""Idea 44, step 2: python3 first_level_judge.py OUT [OUT ...] judges what first_level.py's program wrote. The last 96 places are judged, the others are learnt from.
For every stop: the stop of the shared table whose time differs from its own by the steadiest amount, and that amount. "sure": a chance of 95% or more that the colour is right, from how much the amount varied.
Veto: a place from which more than a tenth of the table's stops are a day or more away in every hour."""
import numpy as np, json, sys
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
for name in sys.argv[1:]:
    j=json.load(open(name+'.json')); P=len(j['places']); T=np.fromfile(name+'.truth','f4').reshape(P,-1); N=np.fromfile(name+'.near','f4').reshape(P,-1); rt=np.array(j['regJudge']); rp=np.array(j['regPlace'])
    ok=(T<1439).mean(1)>.3; T,N,rp=T[ok],N[ok],rp[ok]; use=(T<1439).mean(0)>.5; T,rt=T[:,use],rt[use]; N=N[:,(N<1439).mean(0)>.9]; P=len(T); far=rt[None]!=rp[:,None]; J=np.arange(P-96,P); t=T[J]; f=far[J]&(t<1439); r=t<1439
    print(name,'| places usable',P,'| stops',use.sum(),'of',len(use),'| table stops',N.shape[1],'| in own region %.0f%%'%(100*(~far[J]&r).sum()/r.sum()))
    e,sd=fit(T,N,far,[P-96],J)[P-96]; hit=step(e)==step(t); k=step(e); s=(ph((E[k+1]-e)/sd)-ph((E[k]-e)/sd))>.95; veto=(N[J]>=1439).mean(1)>.1
    for lab,g in (('all places',np.ones(96,bool)),('without vetoed',~veto)):
        q=f&g[:,None]; per=[hit[i][f[i]].mean() for i in range(96) if g[i] and f[i].sum()>200]; ps=[hit[i][f[i]&s[i]].mean() for i in range(96) if g[i] and (f[i]&s[i]).sum()>200]; own=(~far[J]&r)[g].sum(); 
        print('  %s (%d) | right outside own region %.1f%%, all %.1f%% | worst places %s | two off %.2f%% | sure: %.0f%% shown, right %.1f%%, worst places %s'%(lab,g.sum(),100*hit[q].mean(),100*(hit[q].sum()+own)/(q.sum()+own),' '.join('%.0f'%(100*x) for x in np.sort(per)[:4]),100*(np.abs(k-step(t))>1)[q].mean(),100*s[q].mean(),100*hit[q&s].mean(),' '.join('%.0f'%(100*x) for x in np.sort(ps)[:4])))
