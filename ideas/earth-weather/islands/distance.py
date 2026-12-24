# distance.py WORK : the same growing with straight distance alone, sparse cells left out step by step. Is the split only empty land?
import sys,numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
W=sys.argv[1]+'/';z=np.load(W+'nodes.npz');P,ll=z['P'],z['ll'];st=np.load(W+'state.npz')['st'];E=['Berlin','Brandenburg','Sachsen','Sachsen-Anhalt','Thüringen','Mecklenburg-Vorpommern'];X=np.c_[ll[:,1]*69.7,ll[:,0]*111.2]
for mp in (300,1000,2000,3000,5000,8000,12000):
    k=np.flatnonzero(P>=mp);t=cKDTree(X[k]);p=t.query_pairs(45,output_type='ndarray');d=np.hypot(*(X[k][p[:,0]]-X[k][p[:,1]]).T);best=None
    for r in np.arange(5.5,40,.1):
        m=d<=r;c=connected_components(coo_matrix((np.ones(m.sum()),(p[m,0],p[m,1])),(len(k),len(k))),False)[1];s=np.bincount(c,P[k]);o=np.argsort(-s)[:2]
        if len(o)<2 or s[o[1]]<2e6: continue
        best=(r,[(round(s[g]/1e6,1),round(P[k][(c==g)&np.isin(st[k],E)].sum()/s[g],2)) for g in o])
    print('cells of at least',mp,len(k),'last time two pieces over 2 M:',best)
