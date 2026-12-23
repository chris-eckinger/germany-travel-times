"""What does playing safe at changes cost, and how far can "only 30 minutes" be trusted? Reads felt/h180.bin, h480.bin, h720.bin."""
import numpy as np
A,B,C=[np.fromfile(f'felt/h{c}.bin','<f4').reshape(-1,20000,6) for c in (180,480,720)]; ok=(A[:,:,0]<1e5)&(B[:,:,0]<1e5)&(C[:,:,0]<1e5); t=A[:,:,0]
print('SAFE'); 
for lo,hi in ((15,30),(30,60),(60,90),(90,120),(120,240),(240,480)):
    m=ok&(t>=lo)&(t<hi); print(lo,hi,[('%.0f %.0f %.0f %.0f'%(X[m]-t[m]).mean() if 0 else tuple(np.round(np.percentile(X[:,:,0][m]-t[m],[10,50,90,97]),0))) for X in (B,C)])
r=np.random.default_rng(6)
for X,l in ((B,'8 min'),(C,'12 min')):
    q=X[:,:,0]; sw=[];sp=[]
    for k in range(len(A)):
        i=np.flatnonzero(ok[k]&(t[k]>=30)&(t[k]<120))
        if len(i)<200: continue
        a,b=r.choice(i,4000),r.choice(i,4000); far=abs(t[k,a]-t[k,b])>=10; sw.append(((t[k,a]-t[k,b])*(q[k,a]-q[k,b])<0)[far].mean()); sp.append((q[k,i]-t[k,i]).std())
    g=[]
    for _ in range(3000):
        h=r.integers(20000,size=4); v=ok[:,h].all(1); 
        if v.sum()<10: continue
        x=np.where(v,t[:,h].mean(1),1e9);y=np.where(v,q[:,h].mean(1),1e9); g.append(y[x.argmin()]-y.min())
    g=np.array(g); print(l,'pairs that swap %.1f%%'%(100*np.mean(sw)),'spread %.0f'%np.mean(sp),'groups other place %.0f%% lost mean %.1f over 10: %.1f%%'%(100*(g>0).mean(),g.mean(),100*(g>10).mean()))
print('CLAIM: quickest trip of the day against the average with waiting')
q,mid,share=A[:,:,2],A[:,:,3],A[:,:,4]
for lo,hi in ((10,20),(20,30),(30,45),(45,60),(60,90),(90,150),(150,300)):
    m=ok&(q>=lo)&(q<hi); f=np.percentile(t[m]/q[m],[10,50,90]); print('quickest',lo,hi,m.sum(),'average',np.round(np.percentile(t[m],[10,50,90])),'ratio',np.round(f,2),'share of the day within 5 min of it (percent)',np.round(100*np.percentile(share[m],[10,50,90])),'middle trip',np.round(np.percentile(mid[m]-q[m],[10,50,90])))
m=ok&(q>=27)&(q<33); print('"30 minutes":',m.sum(),'average over 45: %.0f%%, over 60: %.0f%%'%(100*(t[m]>45).mean(),100*(t[m]>60).mean()),np.percentile(t[m],[5,25,50,75,95]))
sw=[]
for k in range(len(A)):
    i=np.flatnonzero(ok[k]&(q[k]>=15)&(q[k]<90))
    if len(i)<200: continue
    a,b=r.choice(i,4000),r.choice(i,4000); far=abs(q[k,a]-q[k,b])>=10; sw.append(((t[k,a]-t[k,b])*(q[k,a]-q[k,b])<0)[far].mean())
print('advert says at least 10 minutes quicker, yet slower on average: %.1f%%'%(100*np.mean(sw)))
