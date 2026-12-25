"""Ideas 44 and 45: python3 first_level_lists.py OUT [OUT ...], after first_level.py's program: the rule "sure and under 18 hours", and lists of 1 to 47 places (40 random lists each)."""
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
for name in names:
    j=json.load(open(name+'.json')); P=len(j['places']); T=np.fromfile(name+'.truth','f4').reshape(P,-1); N=np.fromfile(name+'.near','f4').reshape(P,-1); rt=np.array(j['regJudge']); rp=np.array(j['regPlace'])
    ok=(T<1439).mean(1)>.3; T,N,rp=T[ok],N[ok],rp[ok]; use=(T<1439).mean(0)>.5; T,rt=T[:,use],rt[use]; N=N[:,(N<1439).mean(0)>.9]; P=len(T); far=rt[None]!=rp[:,None]; J=np.arange(P-96,P); t=T[J]; r=t<1439; f=far[J]&r
    e,sd=fit(T,N,far,[P-96],J)[P-96]; hit=step(e)==step(t); k=step(e); s=(ph((E[k+1]-e)/sd)-ph((E[k]-e)/sd))>.95
    def line(s,g=f): 
        q=g&s; per=np.sort([hit[i][q[i]].mean() for i in range(96) if q[i].sum()>200]); return 'shown %.0f%% right %.1f%% worst %s (%d places)'%(100*q.sum()/g.sum(),100*hit[q].mean(),' '.join('%.0f'%(100*x) for x in per[:3]),len(per))
    F=far[J]
    print(name,'| all far %.1f%% |'%(100*hit[f].mean()),'sure:',line(s),'| sure and under 18 h:',line(s&(e<1080)),'| counting unreachable stops too:',line(s&(e<1080),F))
    w=np.where(F,np.minimum(e,1440),t); rng=np.random.default_rng(1); o=[]
    for K in (1,2,4,8,20,47):
        h=[]; two=[]
        for _ in range(40): g=rng.choice(96,K,replace=False); a,b=w[g].mean(0),t[g].mean(0); h.append((step(a)==step(b)).mean()); two.append((np.abs(step(a)-step(b))>1).mean())
        o.append('%d: %.1f%% (worst %.0f)'%(K,100*np.mean(h),100*min(h)))
    print('    lists',' | '.join(o))
