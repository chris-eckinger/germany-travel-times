"""python3 rank_check_all.py FOLDER: rank_check.py for all countries (at.0..2 from rank_truth, ag.0..2 from rank_sample), 80 tiles."""
import sys,numpy as np
from scipy.stats import spearmanr
F=sys.argv[1]; w=np.zeros(24); w[6:10]=2; w[10:16]=1; w[16:20]=2; w/=w.sum()
def rd(n,shape,k):
    p=[np.fromfile(f'{F}/{n}.{i}',k) for i in range(3)]; m=int(np.prod(shape)); p=[x[:len(x)//m*m].reshape((-1,)+shape) for x in p]; N=min(map(len,p)); 
    if n=='at': o=np.empty((sum(map(len,p)),)+shape,k); [o.__setitem__(slice(i,None,3),p[i]) for i in range(3)]; return o
    o=np.empty((3*N,)+shape,k); [o.__setitem__(slice(i,None,3),p[i][:N]) for i in range(3)]; return o
full=rd('at',(24,4),'f8')[...,0]@w; v=rd('ag',(80,24),'<u2'); m=np.minimum(v,1440)@w; print(len(v),'truth',full.min().round(),np.median(full).round(),full.max().round())
for n in (32,64,128,256,512):
    parts=[m[a:a+n].mean(0) for a in range(0,len(m)-n+1,n)][:8]
    if parts: e=np.abs(np.array(parts)-full); print(n,len(parts),'off',np.median(e).round(1),'9/10',np.quantile(e,.9).round(1),'order',np.mean([spearmanr(p,full)[0] for p in parts]).round(5))
