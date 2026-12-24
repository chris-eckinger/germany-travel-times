"""How many printed times ("Erfurt 2:03") does a reader need, and where? And how many colours are in view at once? Reads all.npz, T.npy (80 goals), cand.bin, st.npz.
A reader takes the time of the nearest printed place (label), the middle of the colour range (colour), or the label's time pulled into the colour range (both)."""
import numpy as np
z=np.load('../laser/all.npz'); pop=z['s_population'].astype(float); n=z['s_n']; L=np.flatnonzero((pop>=20)&(n>0)); x=z['s_longitude_e7'][L]/1e7*70.05; y=z['s_latitude_e7'][L]/1e7*111.2; w=pop[L]
T=np.load('T.npy',mmap_mode='r'); r=np.random.default_rng(6); st=np.load('st.npz'); C=np.fromfile('cand.bin','<i4')[:80]
E=np.array([0,15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]); mid=(E[1:]+E[:-1])/2
cx,cy=np.floor(x/4).astype(int),np.floor(y/4).astype(int); key=cx*100000+cy; u,inv=np.unique(key,return_inverse=True); P=np.bincount(inv,w)          # cells of 4 km: residents
gx,gy=np.bincount(inv,w*x)/P,np.bincount(inv,w*y)/P; Pn=np.array([P[(abs(gx-a)<7)&(abs(gy-b)<7)].sum() for a,b in zip(gx,gy)])
core=np.zeros(len(u),int); o=np.lexsort((w,inv)); core[inv[o]]=o                                                                                     # its most populous tile
good=[c for c in range(80) if (np.asarray(T[c,::50])<1e8).mean()>.5]; res={}; cols={}
gl={}                                                                                                                                                # goal's place: its quickest tile
for c in good:
    t=np.asarray(T[c])[L]; g=t.argmin(); qt=np.full(len(u),1e9); np.minimum.at(qt,inv,t); fast=np.zeros(len(u),int); oo=np.lexsort((-t,inv)); fast[inv[oo]]=oo
    for W,H,name in ((400,560,'400 km wide'),(150,210,'150 km wide'),(60,84,'60 km wide')):
        m=np.flatnonzero((abs(x-x[g])<W/2)&(abs(y-y[g])<H/2)&(t<1e6)); 
        if len(m)<300: continue
        s=np.digitize(t[m],E)-1; f=np.bincount(s,w[m],15)/w[m].sum(); a=np.bincount(s,minlength=15)/len(m); cols.setdefault(name,[]).append(((a>.01).sum(),(a>.05).sum(),np.sort(a)[::-1][:4].sum()))
        q=m[r.choice(len(m),3000,p=w[m]/w[m].sum())]; tq=t[q]; b=np.digitize(tq,E)-1; res.setdefault((name,0,'colour'),[]).append(np.c_[mid[b]-tq,tq])
        ce=np.flatnonzero((abs(gx-x[g])<W/2)&(abs(gy-y[g])<H/2)&(qt<1e6)); order=ce[np.argsort(-Pn[ce])]
        for kind in ('towns, station','towns, largest tile'):
            pts=fast if 'station' in kind else core; sp=W/6; S=[]
            for e in order:
                if all(np.hypot(gx[e]-gx[i],gy[e]-gy[i])>sp for i in S): S.append(e)
                if len(S)==20: break
            for N in (1,3,5,7,10,15,20):
                if len(S)<N: continue
                pt=pts[S[:N]]; d=np.hypot(x[q][:,None]-x[pt],y[q][:,None]-y[pt]); lab=t[pt][d.argmin(1)]; res.setdefault((name,N,kind+', label'),[]).append(np.c_[lab-tq,tq])
                res.setdefault((name,N,kind+', both'),[]).append(np.c_[np.clip(lab,E[b],E[b+1])-tq,tq])
print('goals',len(good))
for k,v in cols.items(): v=np.array(v); print('COLOURS',k,'over 1%% of the tiles: median %.0f (max %.0f); over 5%%: %.0f; the four largest cover %.0f%%'%(np.median(v[:,0]),v[:,0].max(),np.median(v[:,1]),100*np.median(v[:,2])))
for k,v in res.items(): v=np.concatenate(v); e=v[:,0]; print(k,'error: half %.0f, ninetieth %.0f | bias %.0f | relative half %.0f%%'%(np.median(abs(e)),np.percentile(abs(e),90),np.median(e),100*np.median(abs(e)/v[:,1])))
