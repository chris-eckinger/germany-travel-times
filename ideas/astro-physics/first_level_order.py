"""Idea 46: python3 first_level_order.py OUT [OUT ...], after first_level_hours.py's program (192 places): which region to calculate first once the quick colours of idea 44 are there. Work = number of judged stops of a region. The country needs several regions."""
import sys,glob,struct,zlib; names=sys.argv[1:]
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
def st(f,n):
    b=open(f,'rb').read()
    for e in range(struct.unpack_from('<I',b,12)[0]):
        at=64+40*e
        if b[at:at+24].rstrip(b'\0').decode()==n:
            k,c,o,s=struct.unpack_from('<4I',b,at+24); d=b[o:o+s]; return np.frombuffer(d if s==c*4 else zlib.decompress(d),'<i4')
W=np.array([.1]*4+[1/30]*6+[.1]*4,'f4')
for name in names:
    j=json.load(open(name+'.json')); P=len(j['places']); TH=np.fromfile(name+'.truth','<u2').reshape(P,-1,14).astype('f4'); NH=np.fromfile(name+'.near','<u2').reshape(P,-1,14); rt=np.array(j['regJudge']); rp=np.array(j['regPlace']); T=TH@W; N=np.stack([NH[i].astype('f4')@W for i in range(P)])
    if P!=192: continue
    use=(T<1439).mean(0)>.5; c=(N<1439).mean(0)>.7; T,TH,rt=T[:,use],TH[:,use],rt[use]; N,NH=N[:,c],NH[:,c]; far=rt[None]!=rp[:,None]; J=np.arange(96,192); t=T[J]; e=np.full(t.shape,1440.,'f4'); sd=np.full(T.shape[1],60.,'f4')
    for s in range(T.shape[1]):
        l=np.arange(96); l=l[far[l,s]&(T[l,s]<1439)]
        if len(l)<8: continue
        v=(T[l,s][:,None]-N[l]).var(0); best=(1e18,)
        for o in np.argpartition(v,12)[:12]:
            n=NH[l,o].astype('f4'); m=(n<1440)&(TH[l,s]<1440)
            if m.sum()<50: continue
            x=(TH[l,s]-n)[m].mean(); r=T[l,s]-np.clip(n+x*(n<1440),0,1440)@W; q=(r**2).mean()
            if q<best[0]: best=(q,o,x)
        if len(best)>1: n=NH[J,best[1]].astype('f4'); e[:,s]=np.clip(n+best[2]*(n<1440),0,1440)@W; sd[s]=max(1,best[0]**.5)
    b=step(e); pw=1-(ph((E[b+1]-e)/sd)-ph((E[b]-e)/sd)); wrong=step(e)!=step(t); f=far[J]
    w,rp=wrong,rp[J]
    R=np.unique(rt); cost=np.array([(rt==r).sum() for r in R]); tot=len(rt); o1=[];o2=[];need=[[],[]]; clean=[]
    near=np.array([[np.median(t[i][rt==r]) for r in R] for i in range(96)])
    for i in range(96):
        go=[k for k,r in enumerate(R) if r!=rp[i]]; W=np.array([w[i][rt==r].sum() for r in R]); D=np.array([pw[i][rt==r].sum() for r in R])
        clean+= [(D[k]/cost[k],W[k]/cost[k]) for k in go]
        for q,(key,o) in enumerate(((near[i],o1),(-D/cost,o2))):
            s=sorted(go,key=lambda k:key[k]); x=np.r_[0,np.cumsum(cost[s])]/cost[go].sum(); y=(W[go].sum()-np.r_[0,np.cumsum(W[s])])/tot; o.append(np.interp([0,.25,.5,.75],x,y)); need[q].append(x[np.argmax(y<=.02)])
    c=np.array(clean); print(name,'right at 0, 1/4, 1/2, 3/4 of the work: nearest',np.round(100-100*np.mean(o1,0),1),'doubtful first',np.round(100-100*np.mean(o2,0),1),'| work until 98%% right: %.0f%% / %.0f%%'%(100*np.mean(need[0]),100*np.mean(need[1])),'| regions with under 2%% expected wrong: %.0f%%, really wrong there %.1f%%'%(100*(c[:,0]<.02).mean(),100*c[c[:,0]<.02,1].mean() if (c[:,0]<.02).any() else 0),'corr %.2f'%np.corrcoef(c.T)[0,1])
