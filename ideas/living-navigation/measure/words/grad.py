import numpy as np; from scipy.spatial import cKDTree
z=np.load('../laser/all.npz'); la,lo=z['s_latitude_e7']/1e7,z['s_longitude_e7']/1e7; pop=z['s_population']; n=z['s_n']; q,w=z['s_access_stations'],z['s_access_seconds']/60.
off=np.r_[0,np.cumsum(n)]; has=n>0; start=off[:-1][has]
XY=np.c_[lo*111.32*np.cos(np.radians(51)),la*111.2]*1.0; XY[:,0]=lo*111.32*np.cos(np.radians(la)); # local distances only
A=np.fromfile('ga.bin','<f4').reshape(80,-1); C=np.fromfile('cand.bin','<i4')[:80]; st=np.load('st.npz'); X,Y=st['X'][C]/1000,st['Y'][C]/1000
r=np.random.default_rng(6); T=np.full((80,len(n)),1e9,'f4')
for g in range(80): T[g,has]=np.minimum.reduceat(A[g][q]+w,start)
np.save('T.npy',T)
live=np.flatnonzero((pop>=20)&has); tree=cKDTree(np.c_[lo[live]*111.32*np.cos(np.radians(51)),la[live]*111.2]); P=pop[live]/pop[live].sum()
R=(.5,1,2,5); res={k:[] for k in R}; far={k:[] for k in R}; base=[]; walks=[]; nr=0
for s in range(60):
    c=r.integers(80); d=np.hypot(X-X[c],Y-Y[c]); near=np.flatnonzero((d<120)&(d>0)); 
    if len(near)<3: continue
    g=np.r_[c,r.choice(near,3,replace=False)]; t=T[g][:,live].mean(0)
    ok=t<150; p=P*ok; i=r.choice(len(live),400,p=p/p.sum()); nr+=1; base.append(t[i])
    for k in R:
        nb=tree.query_ball_point(tree.data[i],k); j=np.array([b[int(np.argmin(t[b]))] for b in nb]); res[k].append(t[i]-t[j]); far[k].append(np.hypot(*(tree.data[i]-tree.data[j]).T))
b=np.concatenate(base); print('sets',nr,'homes',len(b),'average trip %.0f'%b.mean())
bs=lambda x:np.searchsorted([15,30,40,50,60,90,120,180,240],x)
for k in R:
    x=np.concatenate(res[k]); f=np.concatenate(far[k]); print('within %.1f km: gain median %.1f, quarter have over %.1f, tenth over %.1f; over 10 min %.0f%%; of those over 10 min in the same colour field %.0f%%; how far away %.1f km; share of the trip %.0f%%'%(k,np.median(x),*np.percentile(x,[75,90]),100*(x>=10).mean(),100*(bs(b)==bs(b-x))[x>=10].mean(),np.median(f[x>=5]),100*x.mean()/b.mean()))
