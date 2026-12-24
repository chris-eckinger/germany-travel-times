"""Newcomer in a city: which third place opens up most? Germany, Mon-Thu, 8 to 20 h. prep: chooses stops as places; then run felt.c with them; look: reads its result."""
import numpy as np, sys
HX=np.fromfile('hx.bin','<f4').reshape(-1,2); XY=np.fromfile('xy.bin','<f4').reshape(-1,2); off=np.fromfile('homes-off.bin','<i4'); st=np.fromfile('homes-stop.bin','<i4'); sec=np.fromfile('homes-sec.bin','<i4')
C={'Berlin':(13.369,52.525,15),'Hamburg':(10.006,53.553,12),'Munich':(11.558,48.140,11),'Cologne':(6.959,50.943,11)}; K=70
km=lambda c:(C[c][0]*70.056,C[c][1]*111.32)
if sys.argv[1]=='prep':
    r=np.random.default_rng(6); G=[]
    for c in C:
        x,y=km(c); h=np.flatnonzero((np.hypot(HX[:,0]-x,HX[:,1]-y)<C[c][2])&(np.diff(off)>0)); near=np.array([st[off[a]:off[a+1]][sec[off[a]:off[a+1]].argmin()] for a in h]); u=np.unique(near); p=r.choice(u,K-1,replace=False)
        m=np.argsort(np.hypot(XY[:,0]-x,XY[:,1]-y)); G+=[int(m[0])]+list(p); print(c,len(h),'homes',len(u),'stops')
    np.array(G,'<i4').tofile('third-goals.bin')
else:
    A=np.fromfile('third.bin','<f4').reshape(4*K,20000,6)[:,:,0]
    for i,c in enumerate(C):
        x,y=km(c); h=np.flatnonzero(np.hypot(HX[:,0]-x,HX[:,1]-y)<C[c][2]); T=A[i*K:(i+1)*K][:,h]; g=np.fromfile('third-goals.bin','<i4')[i*K:(i+1)*K]
        P=XY[g]; near=np.hypot(P[:,0][:,None]-HX[h,0],P[:,1][:,None]-HX[h,1]).argmin(1); D=T[:,near]    # place to place, by the home nearest to it
        for lim in (20,30):
            R=[]
            for a in range(1,K):
                for b in range(a+1,K):
                    if not 20<=D[a,b]<=50: continue
                    know=(T[a]<=lim)|(T[b]<=lim); two=know.mean(); gain=np.array([(know|(T[k]<=lim)).mean()-two for k in range(K)]); o=np.array([k for k in range(1,K) if k not in(a,b)]); m=np.maximum(D[a,o],D[b,o]); mn=np.minimum(D[a,o],D[b,o]); s=(D[a,o]+D[b,o])
                    ok=o[mn<=45]; 
                    bands=[gain[o[(mn>=l)&(mn<u)]].mean() if ((mn>=l)&(mn<u)).any() else np.nan for l,u in((0,15),(15,25),(25,35),(35,45),(45,70))]
                    R.append([two,gain[0],gain[o].mean(),gain[ok].max() if len(ok) else np.nan,gain[o[s.argmin()]],(gain[o]<gain[0]).mean()]+bands)
            R=np.array(R); q=np.nanmean(R,0)*100; print(c,lim,'min | two known %.0f%% | adds: centre %.0f, chance %.0f, best within 45 min %.0f, middle between both %.0f | centre beats %.0f%% of places | by minutes from the nearer known place 0-15 %.0f, 15-25 %.0f, 25-35 %.0f, 35-45 %.0f, 45-70 %.0f'%tuple(q),len(R))
