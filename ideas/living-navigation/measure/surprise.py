# where is a place much nearer or farther by train than its distance suggests, and is that a matter of the place alone?
from lib import *
first=NA+NT; R,_=rows(); T=overall(R)[:,first:].astype(float); LA,LO=la[first:],lo[first:]; rng=np.random.default_rng(5); ns=T.shape[0]
Dk=np.stack([km(sla[i],slo[i],LA,LO) for i in range(ns)])
def study(name,src):
    t,d=T[src],Dk[src]; use=(d>30)&(t<1439)
    b=np.arange(30,900,20); k=np.clip(np.digitize(d,b),0,len(b)); med=np.array([np.median(t[(k==j)&use]) if ((k==j)&use).sum()>50 else np.nan for j in range(len(b)+1)])
    r=np.log(t/med[k]); r[~use]=np.nan
    o=np.nanmean(r,1,keepdims=True); r1=r-o; h=len(src)//2; p=rng.permutation(len(src)); a,b_=p[:h],p[h:]
    dest=np.nanmean(r1[a],0); rest=r1[b_]-dest          # the place's own share, learnt from the other half of the starts
    v=lambda x:np.nanvar(x)
    print(f'{name}: spread of time at equal distance (st. dev. of the log) {np.sqrt(v(r)):.2f}; share explained by the start {100*(1-v(r1)/v(r)):.0f}%, by the place itself {100*(v(r1[b_])-v(rest))/v(r[b_]):.0f}%, by the pair {100*v(rest)/v(r[b_]):.0f}%')
    q=np.exp(rest); print(f'   pair share: {100*np.nanmean(q<.75):.0f}% of the places a quarter or more quicker than start, place and distance suggest, {100*np.nanmean(q>1.33):.0f}% a third or more slower')
    # do neighbours agree?  (nearest other cell)
    s=rng.choice(len(LA),3000,False); nb=np.array([np.argpartition(km(LA[i],LO[i],LA,LO),1)[1] for i in s]); c=[np.corrcoef(*(lambda x,y,m:(x[m],y[m]))(rest[z,s],rest[z,nb],~np.isnan(rest[z,s]+rest[z,nb])))[0,1] for z in range(len(rest))]
    print(f'   neighbouring cells agree in the pair share: correlation {np.median(c):.2f}')
study('240 random tiles',np.arange(NT)); study('512 big stations',np.arange(NT,NT+NA))
