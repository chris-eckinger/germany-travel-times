import numpy as np
n=1117; L=(50400,52200,54000,55800,57600); a=np.stack([np.fromfile(f'ox-{T}.bin','<f4').reshape(n,-1,2) for T in L]); q=np.arange(300)
for sl in (5,10,20):
  r=[]
  for i in range(5):
    oth=[j for j in range(5) if j!=i]; tr=a[oth].mean(0); te=a[i]; b=tr[...,0].argmin(0); T=tr[b,q,0]
    sh=np.where(tr[...,0]<=T+sl,tr[...,0]-tr[...,1],-1); B=sh.argmax(0)
    f=lambda p:(te[p,q,0],te[p,q,0]-te[p,q,1]); (t0,s0),(t1,s1)=f(b),f(B); ok=(t0<1e5)&(t1<1e5); cnt=ok.sum(); r.append([(t1-t0)[ok].mean(),s0[ok].mean(),s1[ok].mean(),((s1-s0)[ok]>=20).mean()])
  print(sl,'min allowed; at an arrival time not used for choosing: longer %.1f, together %.0f -> %.0f, gain>=20 in %.0f%%'%(*np.mean(r,0)[:3],100*np.mean(r,0)[3]))
al=a.mean(0); b=al[...,0].argmin(0); T=al[b,q,0]; S=T-al[b,q,1]; c=al[...,0]<=T+10; s=np.where(c,al[...,0]-al[...,1],np.nan)
print('groups counted',cnt); print('spread among places within 10 min: median least %.0f most %.0f; places %d'%(np.median(np.nanmin(s,0)),np.median(np.nanmax(s,0)),np.median(c.sum(0))))
