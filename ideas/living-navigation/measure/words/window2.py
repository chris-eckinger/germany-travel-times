"""In views anywhere (centred on random residents): how often do two tiles 15 to 30 minutes apart differ in colour? Usual scale, and the trial "window" counted from the shortest time in view or in the country. Reads all.npz, T.npy."""
import numpy as np
z=np.load('../laser/all.npz'); pop=z['s_population'].astype(float); n=z['s_n']; L=np.flatnonzero((pop>=20)&(n>0)); x=z['s_longitude_e7'][L]/1e7*70.05; y=z['s_latitude_e7'][L]/1e7*111.2; T=np.load('T.npy',mmap_mode='r'); r=np.random.default_rng(6)
E=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080]); H=np.array([30,60,120,360]); A=[c for c in range(80) if (np.asarray(T[c,::50])<1e8).mean()>.5]; A=np.stack([np.asarray(T[c])[L] for c in A]).astype('f4'); st=np.load('st.npz'); R=[]; w=np.array([15,30,45,60,120]); pw=np.cumsum(pop[L])/pop[L].sum()
for k in (1,2,3,5):
    for _ in range(700):                                                       # views centred on a random resident, not on the best place
        t=A[r.choice(len(A),k,replace=False)].mean(0); t=np.where(t<1e6,t,1e9); c=np.searchsorted(pw,r.random()); W=(60,150,400)[r.integers(3)]
        m=np.flatnonzero((abs(x-x[c])<W/2)&(abs(y-y[c])<W*.7)&(t<1e8)); q=t[m]
        if len(m)<300 or len(m)<.97*((abs(x-x[c])<W/2)&(abs(y-y[c])<W*.7)).sum(): continue                    # only views nearly every tile of which has a trip at all hours
        i=r.choice(len(q),(2,40000)); a,b=q[i[0]],q[i[1]]; d=(abs(a-b)>=15)&(abs(a-b)<30); f=lambda B,o:(np.digitize(a-o,B)!=np.digitize(b-o,B))[d].mean()
        R.append((k,W,np.bincount(np.digitize(q,H),minlength=5).max()/len(q),f(E,0),f(w,q.min()),f(w,t.min())))
R=np.array(R)
for k in (1,2,3,5):
    for W in (60,150,400): v=R[(R[:,0]==k)&(R[:,1]==W)]; print(k,W,len(v),'one hue over 90%% in %.0f%% of views | fixed %.0f%%, window from the shortest in view %.0f%%, from the shortest in the country %.0f%%'%(100*(v[:,2]>.9).mean(),*100*v[:,3:].mean(0)))
for lo,hi in ((0,.6),(.6,.8),(.8,.9),(.9,1.01)): v=R[(R[:,2]>=lo)&(R[:,2]<hi)]; print('largest hue',lo,len(v),'fixed %.0f%% view %.0f%% country %.0f%% | window (view) better in %.0f%%'%(*100*v[:,3:].mean(0),100*(v[:,4]>v[:,3]).mean()))
