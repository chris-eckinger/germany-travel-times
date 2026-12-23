"""Do homes and meeting places change when waiting and walking count more, as they feel? Reads f.bin of felt.c."""
import numpy as np
A=np.fromfile('f.bin','<f4').reshape(-1,20000,6); ok=A[:,:,0]<1e5; print(A.shape,'min part',A[ok].min(0))
t,foot,ride,first,chg,n=[A[:,:,i] for i in range(6)]
for lo,hi in ((30,60),(60,90),(90,120),(120,240),(240,480)):
    m=ok&(t>=lo)&(t<hi); print(lo,hi,m.sum(),'on foot %.0f riding %.0f first wait %.0f waiting at changes %.0f changes %.1f'%tuple(np.median(x[m]) for x in (foot,ride,first,chg,n)))
E=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080]); r=np.random.default_rng(6)
W={'foot, all waiting x1.5':(1.5,1.5,1.5,0),'x1.75':(1.75,1.75,1.75,0),'x1.75, first wait at home x1':(1.75,1,1.75,0),'x1.75, first wait x0.5, 5 min per change':(1.75,.5,1.75,5),'x2 all, 10 min per change':(2,2,2,10)}
for name,(wf,w1,wc,pc) in W.items():
    q=ride+wf*foot+w1*first+wc*chg+pc*n; d=[];sw=[];rho=[]
    for k in range(len(A)):
        i=np.flatnonzero(ok[k]&(t[k]>=30)&(t[k]<120)); 
        if len(i)<200: continue
        a,b=r.choice(i,4000),r.choice(i,4000); far=abs(t[k,a]-t[k,b])>=10; sw.append(((t[k,a]-t[k,b])*(q[k,a]-q[k,b])<0)[far].mean())
        o=i[np.argsort(t[k,i])]; d.append(np.abs(np.diff(q[k,o]))); rho.append(np.corrcoef(t[k,i],q[k,i])[0,1])
    d=np.concatenate(d); g=[]
    for _ in range(3000):                                  # groups of 4 homes choose the best of the goals
        h=r.integers(20000,size=4); v=ok[:,h].all(1)
        if v.sum()<10: continue
        x=np.where(v,t[:,h].mean(1),1e9); y=np.where(v,q[:,h].mean(1),1e9); g.append((y[x.argmin()]-y.min(),x[y.argmin()]-x.min()))
    g=np.array(g); print(f'{name}: pairs 10+ min apart that swap {100*np.mean(sw):.1f}% | equal in real time, felt differs: half {np.median(d):.0f} ninetieth {np.percentile(d,90):.0f} | correlation {np.median(rho):.3f} | groups of 4: other place {100*(g[:,0]>0).mean():.0f}%, felt minutes lost mean {g[:,0].mean():.1f}, over 10: {100*(g[:,0]>10).mean():.1f}%')
