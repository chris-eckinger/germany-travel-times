# the place enters through the label of its cell, as the page would do it; rounding of the file included; then calibrated? no.
from labels import *
from scipy.spatial import cKDTree
first=NA+NT; pop=np.fromfile(S+'/colpop.i32',np.int32); R,have=rows(); O=overall(R); K=256; A=O[NT:NT+K]; D=np.round(A[:,:K]/4)*4
rng=np.random.default_rng(1); q=first+np.sort(rng.choice(C-first,5000,False,p=pop[first:]/pop[first:].sum())); tv=np.arange(NT)
tr=cKDTree(np.c_[la[first:],lo[first:]*.63]); pc=first+tr.query(np.c_[sla[:NT],slo[:NT]*.63])[1]
true=O[tv][:,q]; W=np.stack([km(sla[i],slo[i],la[q],lo[q]) for i in tv]).astype(np.float32)*1.33/4.8*60
G,t=fit(A[:,q],D,2); t=(np.round(4*np.sqrt(t))/4)**2; Gp,tp=fit(A[:,pc],D.T,2); tp=(np.round(4*np.sqrt(tp))/4)**2; e=estimate(Gp,tp,G,t,D,W)
print('place by its cell, 256/2, rounded'); print(score(e,true)); print('straight distance and the same cells'); 
sub=NT+np.arange(200); da=np.stack([km(sla[i],slo[i],la[q],lo[q]) for i in sub]); bins=np.r_[0,2,4,7,10,15,20,30,40,60,80,110,150,200,270,350,450,600,1200]; b=np.digitize(da,bins); med=np.array([np.median(O[sub][:,q][b==k]) if (b==k).any() else 0 for k in range(len(bins)+1)])
print(score(med[np.digitize(W*4.8/60/1.33,bins)],true))
per=np.array([(step(e[i])==step(true[i])).mean() for i in range(NT)]); print('per place share in the right step: worst',per.min(),'10%',np.quantile(per,.1),'middle',np.median(per))
