"""When is the map purple (over 6 hours), and what is left when the slider goes to the quickest? T.npy: 80 goals, Germany, average by day, Mon-Thu."""
import numpy as np
z=np.load('../laser/all.npz'); w=z['s_population'].astype(float); L=np.flatnonzero(z['s_n']>0)[::5]; w=w[L]; Ta=np.load('T.npy',mmap_mode='r'); T=np.stack([np.asarray(Ta[c])[L] for c in range(80)]).astype('f4'); good=[c for c in range(80) if (T[c]<1e8).mean()>.5]; T=np.minimum(T,1440); r=np.random.default_rng(6)
for k in(1,2,3,4,6,8):
    R=[]
    for _ in range(80 if k==1 else 400):
        t=T[r.choice(good,k,replace=False)].mean(0); a=[(t<=60).mean(),((t>60)&(t<=120)).mean(),((t>120)&(t<=360)).mean(),(t>360).mean(),(t>240).mean(),t.min()]; big=max(((t>l)&(t<=u)).mean() for l,u in((0,30),(30,60),(60,120),(120,360),(360,1441))); m=t.min(); R.append(a+[big,(t<=m+15).mean(),(t<=m+30).mean(),w[t>360].sum()/w.sum()])
    R=np.array(R); q=R.mean(0); print(k,'places: tiles to 1 h %.0f%%, 1-2 h %.0f%%, 2-6 h %.0f%%, over 6 h %.0f%%'%tuple(100*q[:4]),'| quickest tile %.0f min | largest single hue %.0f%%, over 80%% in %.0f%% of maps | within 15 min of quickest %.1f%%, 30 min %.1f%% | residents over 6 h %.0f%%'%(np.median(R[:,5]),100*q[6],100*(R[:,6]>.8).mean(),100*q[7],100*q[8],100*q[9]))
