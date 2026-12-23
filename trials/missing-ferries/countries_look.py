import numpy as np,pickle,json,sys
import os;W=os.environ['WORK']+'/';F=pickle.load(open(W+'ew/F.pkl','rb'))
R=np.concatenate([np.loadtxt(W+f'ew/a{i}.txt',ndmin=2) for i in range(int(sys.argv[1]))]);q=np.fromfile(W+'eu/q.bin').reshape(-1,2)
a=q[R[:,0].astype(int)];b=q[R[:,1].astype(int)];d=np.hypot((a[:,0]-b[:,0])*111.2,(a[:,1]-b[:,1])*111.32*np.cos(np.radians(a[:,0])));g=R[:,2]-R[:,3]
print('pairs',len(R),'5+ faster',(g>=5).sum(),round((g>=5).mean()*100,2),'% | 20+',(g>=20).sum(),'| under 20 km',((g>=5)&(d<20)).sum(),(d<20).sum());o=[]
for k,f in enumerate(F):
    w=(R[:,4]==k)&(g>=5);n=w&(d<20);o.append((R[w,2].sum()-R[w,3].sum(),w.sum(),np.median(g[w]) if w.any() else 0,n.sum(),np.median(g[n]) if n.any() else 0,g[w].max() if w.any() else 0,f[0],f[2],round(f[3]),round(f[4]),f[5],f[6],f[1],[round(x,2) for x in f[7]]))
for x in sorted(o,key=lambda x:-x[0]):
    if x[1]:print(*[round(float(v),1) if isinstance(v,float) else v for v in x],sep=' | ')
print('no effect:',[(x[6],x[7]) for x in o if not x[1]])
