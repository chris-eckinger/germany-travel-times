"""Do suspicion and residents put the true faults at the top of the list? (They do not: see section 17.)
   python3 score.py LIVE FAULTY REPAIRED TILES.npz: three folders with germany.*.bin"""
import sys; DIR=dict(zip(("ed2/old","ed/new","ed2/new"),sys.argv[1:4])); TILES=sys.argv[4]
import sys,numpy as np; from scipy.spatial import cKDTree; from collections import Counter
from editions import *
z=np.load(TILES); pop=z['s_population'].reshape(-1,7).sum(1); la=z['s_latitude_e7'][::7]/1e7; lo=z['s_longitude_e7'][::7]/1e7
xy=lambda a,o:np.c_[a*111.2,(o-10)*111.2*np.cos(np.radians(51.2+0*a))*np.cos(np.radians(a))/np.cos(np.radians(51.2+0*a))]
H=xy(la,lo); print('residents',pop.sum())
def serve(F,k):
    D=load(F,'germany',k); i=once(D); q=D['q'][i]; N=D['stations']; calls=np.bincount(q,minlength=N); hh=np.unique(q*100+np.minimum(D['t'][i]//3600,29)); hrs=np.bincount(hh//100,minlength=N); return D,calls,hrs
from collections import defaultdict
KS=('weekday','friday','saturday','sunday'); E={(e,k):serve(DIR[e],k) for e in ('ed2/old','ed/new','ed2/new') for k in KS}
base=E['ed2/old','weekday'][0]; N=base['stations']; bla,blo=base['la'],base['lo']
# old stop -> calls within 150 m in each edition, so that renumbering and small moves do not count
tr={e:cKDTree(xy(E[e,'weekday'][0]['la'],E[e,'weekday'][0]['lo'])) for e in ('ed2/old','ed/new','ed2/new')}
P0=xy(bla,blo); near={e:tr[e].query_ball_point(P0,.15) for e in tr}
def around(e,k): c=E[e,k][1]; return np.array([c[l].sum() if l else 0 for l in near[e]],float)
V={(e,k):around(e,k) for e in tr for k in KS}
# residents within 600 m of each old stop
ht=cKDTree(H); rs=np.array([pop[l].sum() if l else 0 for l in ht.query_ball_point(P0,.6)],float)
names=[base['name'](i) for i in range(N)]; newname=defaultdict(list); D=E['ed/new','weekday'][0]; cn=sum(E['ed/new',k][1] for k in KS)
for i in np.flatnonzero(cn>0): newname[D['name'](int(i))].append(i)
moved=np.zeros(N,bool)
for i in range(N):
    for j in newname.get(names[i],()): 
        if .15<np.hypot(*(xy(D['la'][[j]],D['lo'][[j]])[0]-P0[i])): moved[i]=1
for k in KS:
    o,b,r=V['ed2/old',k],V['ed/new',k],V['ed2/new',k]; lost=(o-b).clip(0); cand=(o>=6)&(b<=.5*o); truth=cand&(r-b>=.5*(o-b))
    oth=[x for x in KS if x!=k]; keeps=np.max([np.where(V['ed2/old',x]>=6,V['ed/new',x]/np.maximum(V['ed2/old',x],1),0) for x in oth],0); share=lost/np.maximum(o,1)
    S1={'loss in calls':lost,'residents x share lost':rs*share,'gone entirely':(b==0)*rs*1.0,'gone x residents, not moved':(b==0)*rs*~moved,'one day only x residents':rs*share*(keeps>=.9)}
    print('=====',k,'candidates',cand.sum(),'known faults among them',truth.sum(),'(%.0f%%)'%(100*truth.sum()/max(1,cand.sum())),'moved',(cand&moved).sum(),'of which faults',(truth&moved).sum())
    for n_,s in S1.items(): o_=np.argsort(-np.where(cand,s,-1)); print(f'   {n_:32s} faults among the first 50/100/200/500:',[int(truth[o_[:m]].sum()) for m in (50,100,200,500)])
