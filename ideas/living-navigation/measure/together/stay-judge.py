import numpy as np
def load(f):
    n=950;o=np.fromfile(f,'<f4').reshape(n,n,5);A=o[...,0].copy();return A,o[...,3].T-o[...,1],o[...,4].T-o[...,2]
for f in ('mix/week.bin','mix2/week.bin'):
    A,day,eve=load(f);A,day,eve=A[450:,:450],day[450:,:450],eve[450:,:450]; print(f,'homes at random stops, places at busy stops')
    for lo,hi in ((0,60),(60,90),(90,120),(120,180),(180,240),(240,300),(300,360)):
        q=(A>=lo)&(A<hi);print('%3d-%3d %6d evening %3.0f%% day %3.0f%%'%(lo,hi,q.sum(),100*(eve[q]>=180).mean(),100*(day[q]>=360).mean()))
A,day,eve=load('mix2/week.bin');r=np.random.default_rng(4);B=slice(450,950)
for name,pool in (('homes at busy stops',np.arange(450,950)),('homes at random stops',np.arange(450))):
  for k in (3,5):
    e={};
    for _ in range(3000):
        c0=r.choice(pool); near=pool[(A[c0,pool]<240)|(pool==c0)]
        if len(near)<k:continue
        g=r.choice(near,k,replace=False);T=np.where(np.arange(450,950)[:,None]==g,0,A[450:,:][:,g]);m=T.mean(1);x=T.max(1)
        E=((eve[450:,:][:,g]>=180)|(T==0)).all(1);D=((day[450:,:][:,g]>=360)|(T==0)).all(1)
        for nm,v in (('average',m),('longest',x)):
            for lo,hi,w,ok in ((0,60,'evening',E),(60,90,'evening',E),(90,120,'day',D),(120,180,'day',D),(180,240,'day',D)):
                q=(v>=lo)&(v<hi);a=e.setdefault((nm,w,lo,hi),[0,0]);a[0]+=ok[q].sum();a[1]+=q.sum()
    print(name,'group',k,'all of them:',' | '.join('%s %d-%d %s %.0f%%'%(a[0],a[2],a[3],a[1],100*v[0]/max(1,v[1])) for a,v in e.items()))
