"""Do the 15 shades sit where the travel times are? Share of tiles and residents in each shade for one to five places, and how much a scale of equally filled shades would tell. Reads all.npz, T.npy."""
import numpy as np
z=np.load('../laser/all.npz'); pop=z['s_population'].astype(float); n=z['s_n']; L=np.flatnonzero((pop>=20)&(n>0)); x=z['s_longitude_e7'][L]/1e7*70.05; y=z['s_latitude_e7'][L]/1e7*111.2; w=pop[L]; T=np.load('T.npy',mmap_mode='r'); r=np.random.default_rng(6)
E=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080]); N=['0-15','15-30','30-40','40-50','50-60','60-90','90-120','2-3h','3-4','4-5','5-6','6-8','8-12','12-18','18-24']; A=[c for c in range(80) if (np.asarray(T[c,::50])<1e8).mean()>.5]; A=np.stack([np.asarray(T[c])[L] for c in A]).astype('f4'); H=lambda p:-(p[p>0]*np.log2(p[p>0])).sum()
for k in (1,2,3,5):
    for W in (60,150,400,2000):
        S=[];Q=[];e=[]
        for g in ([[i] for i in range(len(A))] if k==1 else [r.choice(len(A),k,replace=False) for _ in range(60)]):
            t=A[g].mean(0); c=np.where(t<1e6,t,1e9).argmin(); m=(abs(x-x[c])<W/2)&(abs(y-y[c])<W*.7)&(t<1e6)
            if m.sum()<300: continue
            s=np.digitize(t[m],E); S.append(np.bincount(s,minlength=15)/m.sum()); e.append(H(S[-1])); Q.append(t[m])
        p=np.mean(S,0); print(f'{k} place(s) {W} km: used of 15 shades in effect {2**np.mean(e):.1f} | share % '+' '.join(f'{N[i]}:{100*p[i]:.0f}' for i in range(15) if p[i]>.005))
