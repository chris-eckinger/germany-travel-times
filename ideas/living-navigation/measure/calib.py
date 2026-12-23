# idea 1, near the place: correct the estimate by travel-time band and straight distance; learnt on half of the places, judged on the others
from labels import *
from scipy.spatial import cKDTree
first=NA+NT; pop=np.fromfile(S+'/colpop.i32',np.int32); R,_=rows(); O=overall(R); K=256; A=O[NT:NT+K]; D=np.round(A[:,:K]/4)*4
rng=np.random.default_rng(1); q=first+np.sort(rng.choice(C-first,5000,False,p=pop[first:]/pop[first:].sum())); tv=np.arange(NT)
tr=cKDTree(np.c_[la[first:],lo[first:]*.63]); pc=first+tr.query(np.c_[sla[:NT],slo[:NT]*.63])[1]
true=O[tv][:,q]; dk=np.stack([km(sla[i],slo[i],la[q],lo[q]) for i in tv]).astype(np.float32); W=dk*1.33/4.8*60
G,t=fit(A[:,q],D,2); Gp,tp=fit(A[:,pc],D.T,2); e=estimate(Gp,tp,G,t,D,W)
be=np.array([0,20,40,60,80,100,120,150,180,240,300,420,600]); bk=np.array([0,2,4,7,10,15,20,30,40,60,90,150,300])
def key(e,d): return np.digitize(e,be)*20+np.digitize(d,bk)
out=np.zeros_like(e)
for a,b in ((tv%2==0,tv%2==1),(tv%2==1,tv%2==0)):
    k=key(e[a],dk[a]).ravel(); r=(true[a]-e[a]).ravel(); o=np.argsort(k); ks,st=np.unique(k[o],return_index=True); tab=np.zeros(400)
    for kk,g in zip(ks,np.split(r[o],st[1:])): tab[kk]=np.median(g) if len(g)>=40 else 0
    out[b]=e[b]+tab[key(e[b],dk[b])]
print('plain'); print(score(e,true)); print('corrected, places not used for learning'); print(score(np.maximum(out,1),true))
