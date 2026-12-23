"""How much of the coloured map survives in a few sentences? Reach by direction, plus towns with their times.
   Reads tiles with residents and walks (all.npz), travel times per goal (T.npy from grad.py), goals (cand.bin), stop positions (st.npz)."""
import numpy as np
z=np.load('../laser/all.npz'); la,lo=z['s_latitude_e7']/1e7,z['s_longitude_e7']/1e7; pop=z['s_population']
live=np.flatnonzero((pop>=20)&(z['s_n']>0)); la,lo,pop=la[live],lo[live],pop[live].astype(float); T=np.asarray(np.load('T.npy',mmap_mode='r')[:,live])
C=np.fromfile('cand.bin','<i4'); h=__import__('sys'); h.path.insert(0,'../dbl/prep'); from container import read_container
_,s=read_container('../dbl/data/built/native/stations.raw.bin'); LA,LO=s['latitude_e7']/1e7,s['longitude_e7']/1e7
B=np.array([60,120,180,360]); rng=np.random.default_rng(3); names='N NE E SE S SW W NW'.split()
def nm(q): a,b=s['name_offsets'][q:q+2]; return bytes(s['names_utf8'][a:b]).decode()
def dist(a,b): x=(lo-b)*111.32*np.cos(np.radians(51)); y=(la-a)*111.2; return x,y,np.hypot(x,y)
def reach(d,t,w):          # distance up to which the typical resident is within each limit
    o=np.argsort(d); d,t,w=d[o],t[o],w[o]; e=np.arange(0,205,5); r=[]
    med=[np.median(t[(d>=a)&(d<a+10)]) if ((d>=a)&(d<a+10)).sum()>30 else np.nan for a in e]
    m=np.array(med); 
    for b in B: k=np.flatnonzero(m>b); r.append(e[k[0]]+5 if len(k) else 205)
    return np.maximum.accumulate(r)
tot={k:[0,0,0] for k in ('one number for all','nine parts','nine parts + 12 towns','distance only','8 directions','8 directions + 12 towns','8 directions + 25 towns')}
kinds={'one place':[[i] for i in rng.choice(80,30,replace=False)],'group of 3':[]}
while len(kinds['group of 3'])<30:
    c=rng.integers(80); d=np.hypot((LO[C[:80]]-LO[C[c]])*70,(LA[C[:80]]-LA[C[c]])*111.2); n=np.flatnonzero((d<120)&(d>0))
    if len(n)>1: kinds['group of 3'].append([c,*rng.choice(n,2,replace=False)])
for kind,gs in kinds.items():
    res={k:[] for k in tot}
    for gi,g in enumerate(gs):
        t=T[g].mean(0); a,b=LA[C[g]].mean(),LO[C[g]].mean(); x,y,d=dist(a,b); m=(d<200)&(t<1e6); idx=np.flatnonzero(m); dd,tt,w=d[m],t[m],pop[m]; sec=np.round(np.degrees(np.arctan2(x[m],y[m]))/45).astype(int)%8
        true=np.searchsorted(B,tt,'right'); r0=reach(dd,tt,w); p0=np.searchsorted(r0,dd,'right'); R=np.array([reach(dd[sec==k],tt[sec==k],w[sec==k]) if (sec==k).sum()>300 else r0 for k in range(8)]); p1=(dd[:,None]>=R[sec]).sum(1)
        preds={'distance only':p0,'8 directions':p1}; tl=[]
        for n in (12,25):
            p=p1.copy(); used=[]
            for q in C:                                        # busiest stops first, at least 20 km apart
                D=np.hypot((lo[idx]-LO[q])*111.32*np.cos(np.radians(51)),(la[idx]-LA[q])*111.2)
                if D.min()>1.5 or any(np.hypot((LO[q]-LO[u])*70,(LA[q]-LA[u])*111.2)<20 for u in used): continue
                near=D<6; p[near]=np.searchsorted(B,np.median(tt[D<3]) if (D<3).any() else np.median(tt[near]),'right'); used.append(q); 
                if n==12: tl.append((nm(q),int(np.median(tt[near]))))
                if len(used)==n: break
            preds['8 directions + %d towns'%n]=p
        fx=np.clip(((x[m]+200)/400*3).astype(int),0,2); fy=np.clip(((y[m]+200)/400*3).astype(int),0,2); f=3*fy+fx; F=np.array([np.median(tt[f==k]) if (f==k).any() else 0 for k in range(9)]); pf=np.searchsorted(B,F[f],'right')
        p=pf.copy(); used=[]
        for q in C:
            D=np.hypot((lo[idx]-LO[q])*111.32*np.cos(np.radians(51)),(la[idx]-LA[q])*111.2)
            if D.min()>1.5 or any(np.hypot((LO[q]-LO[u])*70,(LA[q]-LA[u])*111.2)<20 for u in used): continue
            p[D<6]=np.searchsorted(B,np.median(tt[D<3]) if (D<3).any() else np.median(tt[D<6]),'right'); used.append(q)
            if len(used)==12: break
        preds['nine parts']=pf; preds['nine parts + 12 towns']=p
        one=np.full(len(tt),np.searchsorted(B,np.median(tt),'right')); preds['one number for all']=one
        for k,p in preds.items(): res[k].append((w[p==true].sum()/w.sum(),w[abs(p-true)>1].sum()/w.sum()))
        if gi==0: print(kind,[nm(C[i]) for i in g],'| within 1 h / 2 h, km:',', '.join('%s %d/%d'%(names[k],R[k][0],R[k][1]) for k in range(8)),'|',tl)
    for k,v in res.items(): v=np.array(v); print('  %-26s right colour range for %.0f%% of residents (worst tenth of maps %.0f%%), two or more ranges off %.1f%%'%(k,100*v[:,0].mean(),100*np.percentile(v[:,0],10),100*v[:,1].mean()))
