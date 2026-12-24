"""Three visitor questions on real groups: 1 a quieter home at the same travel time; 2 one person may not come; 3 a group that meets often. Reads all.npz, T.npy (80 goals, average by day, Mon-Thu)."""
import numpy as np, sys
from scipy.spatial import cKDTree
z=np.load('../laser/all.npz'); pop=z['s_population'].astype(float); n=z['s_n']; xa=z['s_longitude_e7']/1e7*70.05; ya=z['s_latitude_e7']/1e7*111.2
L=np.flatnonzero((pop>=20)&(n>0)); x=xa[L]; y=ya[L]; w=pop[L]; Ta=np.load('T.npy',mmap_mode='r'); r=np.random.default_rng(6)
T=np.stack([np.asarray(Ta[c])[L] for c in range(80)]).astype('f4'); good=[c for c in range(80) if (T[c,::50]<1e8).mean()>.5]; at=T.argmin(1); E=np.hypot(x[at][:,None]-x[at],y[at][:,None]-y[at])
def q1():
    # residents within 1 km, by a 0.5 km grid
    P=np.flatnonzero(pop>0); g=0.25; kx=np.floor(xa/g).astype(int); ky=np.floor(ya/g).astype(int); kx-=kx.min(); ky-=ky.min(); H=np.zeros((kx.max()+9,ky.max()+9),'f4'); np.add.at(H,(kx[P],ky[P]),pop[P])
    from scipy.ndimage import convolve; k=np.array([[1. if (i*i+j*j)*g*g<=1 else 0 for i in range(-4,5)] for j in range(-4,5)]); D=convolve(H,k,mode='constant')[kx[L],ky[L]]
    print('people with fewer than 1,500 within 1 km, whole country: %.0f%%'%(100*w[D<1500].sum()/w.sum()), 'middle person', D[np.argsort(D)][np.searchsorted(np.cumsum(w[np.argsort(D)]),w.sum()/2)]); big=[c for c in range(80) if w[np.hypot(x-x[at[c]],y-y[at[c]])<8].sum()>250000]; print('q1 goals in or by large towns',len(big))
    for t0 in (20,30,40,50,60):
        R=[]
        for c in big:
            t=T[c]; s=np.flatnonzero((t>=t0-5)&(t<t0+5)); 
            if w[s].sum()<3000: continue
            o=s[np.argsort(D[s])]; cw=np.cumsum(w[o])/w[o].sum(); med=D[o[np.searchsorted(cw,.5)]]; q10=D[o[np.searchsorted(cw,.1)]]
            more=np.flatnonzero((t>=t0+5)&(t<t0+15)); m10=np.nan
            if len(more): o2=more[np.argsort(D[more])]; c2=np.cumsum(w[o2])/w[o2].sum(); m10=D[o2[np.searchsorted(c2,.1)]]
            R.append((med,q10,m10,w[s][D[s]<1500].sum()/w[s].sum()))
        R=np.array(R); print(t0,'min: neighbours within 1 km, half of the people have over %d; the quietest tenth under %d; with 10 min more under %d; share of people with fewer than 1,500: %.0f%%'%(*np.nanmedian(R[:,:3],0),100*np.median(R[:,3])),len(R))
    near=T[big].min(0); q=D<1500
    for a,b in (('few neighbours',q),('everybody',q|True)): print(a,'to the nearest of these towns: '+', '.join('%d min %.0f%%'%(m,100*w[b&(near<=m)].sum()/w[b].sum()) for m in (30,45,60,90,120)))
    first={}
    for lim in (1500,3000,5000):
        F=[]
        for c in big:
            o=np.flatnonzero((D<lim)&(np.hypot(x-x[at[c]],y-y[at[c]])<60)); o=o[np.argsort(T[c][o])]; F.append(T[c][o][np.searchsorted(np.cumsum(w[o]),3000)])
        print('fewer than',lim,'neighbours: the first 3,000 residents live within %.0f min of the centre (half of the towns), %.0f to %.0f in eight of ten'%tuple(np.percentile(F,[50,10,90])))
def group(k,near):
    if near:
        c=r.integers(80); q=np.flatnonzero((E[c]>12)&(E[c]<60)); return [c]+list(r.choice(q,k-1,replace=False)) if len(q)>=k-1 else None
    return list(r.choice(good,k,replace=False))
def q2():
  sub=np.arange(0,len(L),5); U=np.minimum(T[:,sub],1440)
  for near in (0,1):
   for k in (3,4,5,6,8):
    O=[]
    while len(O)<400:
        g=group(k,near)
        if g is None: continue
        t=U[g]; rest=t[1:]; bw=rest.mean(0).min(); ball=t.mean(0).min()
        if ball>1000: continue
        row=[]
        for u in (0,.5,1):
            i=(rest.sum(0)+u*t[0]).argmin(); row+=[t[:,i].mean()-ball, rest[:,i].mean()-bw]   # comes / does not come: minutes per person above the best for those there
        O.append(row)
    O=np.array(O); m=O.mean(0); p=lambda a:100*(a>15).mean()
    print('near' if near else 'country',k,'| left out: comes %.0f (>15 min in %.0f%%), not %.0f | half weight: comes %.0f (%.0f%%), not %.0f (%.0f%%) | full: comes %.0f, not %.0f (%.0f%%)'%(m[0],p(O[:,0]),m[1],m[2],p(O[:,2]),m[3],p(O[:,3]),m[4],m[5],p(O[:,5])))
def fair(t):
    k=len(t); s=-np.sort(-t,0); v=np.array([(2*(k-i)-1)/k**2 for i in range(k)]); return (v[:,None]*s).sum(0)
def q3():
  sub=np.arange(0,len(L),5); U=np.minimum(T[:,sub],1440)
  for near in (0,1):
   for k in (2,3,4,6):
    O=[]
    while len(O)<400:
        g=group(k,near)
        if g is None: continue
        t=U[g]; m=t.mean(0); lo=m.min()
        if lo>1000: continue
        i=m.argmin(); f=fair(t).argmin(); c=np.flatnonzero(m<=lo+5); two=(t[:,[i]]+t[:,c])/2; j=two.max(0).argmin()
        # any pair within the tie, 300 tries
        best=two.max(0)[j]; pair=(i,c[j])
        a=r.choice(c,300); b=r.choice(c,300); s=((t[:,a]+t[:,b])/2).max(0)
        if s.min()<best: e=s.argmin(); best=s[e]; pair=(a[e],b[e])
        O.append((m[i],t[:,i].max(),m[f],t[:,f].max(),m[list(pair)].mean(),best,(t[:,c].max(0)).min(), np.hypot(x[sub][pair[0]]-x[sub][pair[1]],y[sub][pair[0]]-y[sub][pair[1]])))
    O=np.array(O); print('near' if near else 'country',k,'| best average always %.0f / %.0f | short and fair always %.0f / %.0f | two places of the tie in turn %.0f / %.0f | the fairest single place of the tie: %.0f | apart (half) %.0f km'%(*O[:,:7].mean(0),np.median(O[:,7])),'| in turn beats best single of the tie by >10 min in %.0f%%'%(100*(O[:,6]-O[:,5]>10).mean()))
for f in sys.argv[1:]: globals()[f]()
