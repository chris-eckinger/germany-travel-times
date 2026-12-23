import os
import numpy as np,pickle
W=os.environ['WORK']+'/';F=pickle.load(open(W+'fe/F.pkl','rb'))
R=np.concatenate([np.loadtxt(W+f'fe/r{i}.txt') for i in(0,1)]);q=np.fromfile(W+'ko/q.bin').reshape(-1,3)
g=R[:,2]-R[:,3];d=np.hypot(*(q[R[:,0].astype(int),:2]-q[R[:,1].astype(int),:2]).T)/1000
print('pairs',len(R),'5 min faster',(g>=5).sum(),(g>=5).mean().round(4),'20 min',(g>=20).sum(),'under 20 km',((g>=5)&(d<20)).sum(),(d<20).sum())
print('places with a pair that gains 5+',len(set(R[g>=5,0])),'of',len(set(R[:,0])))
o=[]
for k,f in enumerate(F):
    w=(R[:,4]==k)&(g>=5);b=R[w&(g==g[w].max())][0] if w.any() else None
    near=(R[:,4]==k)&(g>=5)&(d<20);o.append((R[w,2].sum()-R[w,3].sum(),w.sum(),near.sum(),np.median(g[near]) if near.any() else 0,g[w].max() if w.any() else 0,f[1],round(f[3]),round(f[4],1),f[5],f[7],f[0]))
for x in sorted(o,key=lambda x:-x[0]):print(*[round(v,1) if isinstance(v,float) else v for v in x],sep=' | ')
