# areas fenced off by jumps: cut the strong edges, look at what falls apart
import numpy as np, json
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
T=np.array(json.load(open('tiles.json')));N=len(T);w=T[:,2];z=np.load('fronts.npz');E,mean,ok=z['E'],z['mean'],z['ok']
s=np.zeros(N);sg=mean
rows={}
for lim in (25,35,45):
    k=ok&(np.abs(mean)<lim);_,l=connected_components(coo_matrix((np.ones(k.sum()),(E[k,0],E[k,1])),shape=(N,N)),directed=False);n=np.bincount(l);res=np.bincount(l,w)
    c=ok&(l[E[:,0]]!=l[E[:,1]])
    a,b=l[E[c,0]],l[E[c,1]];st=np.bincount(a,mean[c],len(n))-np.bincount(b,mean[c],len(n));cnt=np.bincount(a,minlength=len(n))+np.bincount(b,minlength=len(n));st=st/np.maximum(cnt,1)
    pick=[i for i in np.where((n>=6)&(n<20000)&(st>30))[0]]
    print('limit',lim,'areas of 6+ tiles that are worse than around:',len(pick),'residents',int(res[pick].sum()))
    for i in sorted(pick,key=lambda i:-res[i])[:22 if lim==35 else 6]:
        q=np.where(l==i)[0];print('  %.2f N %.2f E  tiles %d residents %d  %d min worse at the edge  box %.2f-%.2f N %.2f-%.2f E'%(np.average(T[q,0],weights=w[q]+.1),np.average(T[q,1],weights=w[q]+.1),n[i],res[i],st[i],T[q,0].min(),T[q,0].max(),T[q,1].min(),T[q,1].max()))
