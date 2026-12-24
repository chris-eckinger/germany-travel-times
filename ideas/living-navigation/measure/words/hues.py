"""The page's scale has 5 hues with 14 borders. How many hues and shades are in view, and how far does a reader get with the hue alone? Reads all.npz, T.npy."""
import numpy as np
z=np.load('../laser/all.npz'); pop=z['s_population'].astype(float); n=z['s_n']; L=np.flatnonzero((pop>=20)&(n>0)); x=z['s_longitude_e7'][L]/1e7*70.05; y=z['s_latitude_e7'][L]/1e7*111.2; w=pop[L]; T=np.load('T.npy',mmap_mode='r'); r=np.random.default_rng(6)
E=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080]); H=np.array([30,60,120,360]); A=[c for c in range(80) if (np.asarray(T[c,::50])<1e8).mean()>.5]; A=np.stack([np.asarray(T[c])[L] for c in A]).astype('f4')
hm=np.array([15,45,90,240,900]); B=np.r_[0,E,1440.]; mid=(B[1:]+B[:-1])/2
for k in (1,2,3,5):
    G=[[i] for i in range(len(A))] if k==1 else [r.choice(len(A),k,replace=False) for _ in range(60)]
    for W,HH in ((60,84),(150,210),(400,560),(2000,2000)):
        o=[]
        for g in G:
            t=A[g].mean(0); c=np.argmin(np.where(t<1e6,t,1e9)); m=(abs(x-x[c])<W/2)&(abs(y-y[c])<HH/2)&(t<1e6)
            if m.sum()<300: continue
            t=t[m]; s=np.bincount(np.digitize(t,E),minlength=15)/len(t); h=np.bincount(np.digitize(t,H),minlength=5)/len(t); q=w[m]/w[m].sum(); e=abs(hm[np.digitize(t,H)]-t)/t; f=abs(mid[np.digitize(t,E)]-t)/t
            i=r.choice(len(t),(2,4000)); d=abs(t[i[0]]-t[i[1]])>=.2*np.maximum(t[i[0]],t[i[1]]); hh=np.digitize(t,H); ss=np.digitize(t,E)
            o.append(((s>.01).sum(),(h>.01).sum(),(h>.1).sum(),h.max(),100*np.median(e),100*np.median(f),100*(hh[i[0]]!=hh[i[1]])[d].mean(),100*(ss[i[0]]!=ss[i[1]])[d].mean()))
        o=np.median(np.array(o,float),0); print(f'{k} place(s), view {W} km: shades over 1% {o[0]:.0f}, hues over 1% {o[1]:.0f}, over 10% {o[2]:.0f}, largest hue {100*o[3]:.0f}% | read by hue: {o[4]:.0f}% off, by shade {o[5]:.0f}% | pairs of tiles 20% apart told apart by hue {o[6]:.0f}%, by shade {o[7]:.0f}%')
