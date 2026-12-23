# best meeting place by the timetable against by the expected arrival, for random groups
import numpy as np,sys
D=sys.argv[1] if len(sys.argv)>1 else '.'; H=287; S='../de2/'
P=len(np.fromfile(D+'/place.i32','<i4')); A=np.full((P,2,H),np.nan)
for p in range(4):
    a=np.fromfile(f'{D}/l_{p}.u16','<u2'); n=len(a)//(2*H); a=a[:n*2*H].reshape(n,2,H)/10; A[np.arange(p,P,4)[:n]]=a
A=A[~np.isnan(A[:,0,0])]; print(len(A),'places'); T,E=A[:,0],A[:,1]
g=E-T; print('minutes more: middle %.0f, 10%% %.0f, 90%% %.0f; share %.1f%%'%(np.median(g),*np.percentile(g,[10,90]),100*np.median(g/T)))
for l,h in ((0,60),(60,120),(120,240),(240,360),(360,1440)):
    m=(T>=l)&(T<h); print(f'  trips {l}-{h} min: n {m.sum()}, +{np.median(g[m]):.0f} (10-90%: {np.percentile(g[m],10):.0f} to {np.percentile(g[m],90):.0f})')
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1439.99]); st=lambda v:np.digitize(v,B)
rng=np.random.default_rng(1)
for name,pool in (('anywhere',np.arange(240)),('ESN cities',np.arange(240,H))):
  for n in (2,3,5,8):
    for rule in ('average','longest'):
      R=[]
      for _ in range(1000):
        c=rng.choice(pool,n,False); f=(lambda x:x.mean(1)) if rule=='average' else (lambda x:x.max(1))
        t,e=f(T[:,c]),f(E[:,c]); i,j=t.argmin(),e.argmin(); r=e-e.min(); o=t-t.min()
        near=(o<=10); gain=e[i]-e[near].min()                   # best by expectation among places within 10 minutes by the timetable
        R.append((i!=j,e[i]-e[j],t[j]-t[i],gain,near.sum(),np.ptp((e-t)[near]),(st(t)!=st(e)).mean(), (st(t)!=st(e-np.median(e-t))).mean()))
      R=np.array(R); print(f'{name:10s} {n} {rule:8s}: other place {100*R[:,0].mean():.0f}% | saves {R[:,1].mean():.1f} min (when other: {R[R[:,0]>0,1].mean():.1f}; best tenth {np.percentile(R[:,1],90):.0f}) for {R[:,2].mean():.1f} by timetable | {np.median(R[:,4]):.0f} places within 10 min, their loss differs by {np.median(R[:,5]):.0f} | colour changes {100*R[:,6].mean():.0f}%, after taking off the usual loss {100*R[:,7].mean():.0f}%')
