# seam.py WORK MINUTES [PART SCENARIO] : the quickest links between the two largest pieces at MINUTES; with a scenario its pairs replace the ones of that area
import sys,glob,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
W=sys.argv[1];z=np.load(W+'/nodes.npz',allow_pickle=True);P,nm,ll=z['P'],z['names'].astype(str),z['ll'];n=len(P)
rd=lambda g:np.concatenate([np.fromfile(f,'<f4').reshape(-1,3) for f in sorted(glob.glob(g))])
e=rd(W+'/pr_?')
if len(sys.argv)>3:
    k=np.load(W+'/part.npy');x=rd(W+'/'+sys.argv[3]+'_?');i=np.zeros(n,bool);i[k]=1;e=e[~(i[e[:,0].astype(int)]&i[e[:,1].astype(int)])];x[:,0]=k[x[:,0].astype(int)];x[:,1]=k[x[:,1].astype(int)];e=np.r_[e,x]
M=coo_matrix((e[:,2],(e[:,0].astype(int),e[:,1].astype(int))),(n,n)).tocsr();T=M.T.tocsr();b=(M+T).multiply(M.astype(bool)).multiply(T.astype(bool)).tocoo();a,c,w=b.row,b.col,b.data/2
for q in map(float,sys.argv[2].split(',')):
    k=w<=q;_,r=connected_components(coo_matrix((w[k],(a[k],c[k])),(n,n)),directed=False);s=np.bincount(r,P);o=np.argsort(-s)[:3];print('at',q,'largest',np.round(s[o]/1e6,2))
A,B=o[:2];k=np.flatnonzero((r[a]==A)&(r[c]==B));k=k[np.argsort(w[k])][:45]
for j in k: print(f'{w[j]:.1f}  {nm[a[j]]} | {nm[c[j]]}  {np.hypot((ll[a[j],0]-ll[c[j],0])*111.2,(ll[a[j],1]-ll[c[j],1])*69):.0f} km')
