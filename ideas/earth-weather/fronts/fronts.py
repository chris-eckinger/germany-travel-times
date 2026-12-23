# fronts: neighbours whose times differ. Always the same way = one tile is simply worse; turning with the starting place = a wall between them
import numpy as np, json
T=np.array(json.load(open('tiles.json')));N=len(T);w=T[:,2];P=json.load(open('places.json'))
t=np.stack([np.fromfile(f't{i}.bin',np.uint16) for i in range(48)]).astype(np.float32);t[t>1400]=np.nan
x=(T[:,1]-10)*111.32*np.cos(np.radians(51));y=(T[:,0]-51)*110.57
from collections import defaultdict
g=defaultdict(list)
for i in range(N): g[int(x[i]//4),int(y[i]//4)].append(i)
E=[(i,j) for (a,b),L in g.items() for i in L for da in(-1,0,1) for db in(-1,0,1) for j in g.get((a+da,b+db),()) if i<j and (x[i]-x[j])**2+(y[i]-y[j])**2<3.6**2]
E=np.array(E);print('pairs',len(E),'per tile',2*len(E)/N)
D=t[:,E[:,0]]-t[:,E[:,1]];ok=np.isfinite(D).all(0);px=(np.array([p[2] for p in P])-10)*111.32*np.cos(np.radians(51));py=(np.array([p[1] for p in P])-51)*110.57
mean=D.mean(0);lo,hi=np.percentile(D,[15,85],axis=0);wall=np.minimum(np.maximum(-lo,0),np.maximum(hi,0))   # both directions at least this strong for 15% of the places
np.savez('fronts.npz',E=E,mean=mean,wall=wall,ok=ok)
print('minutes between neighbours: always the same way 50/90/99%',np.percentile(np.abs(mean[ok]),[50,90,99]).round(1),'| turning 50/90/99/99.9%',np.percentile(wall[ok],[50,90,99,99.9]).round(1))
r=(w[E].min(1)>150)&ok&(T[E].min(1)[:,1]>6)&(T[E].max(1)[:,1]<15);k=np.where(r)[0];seen=[]
for e in k[np.argsort(-wall[k])]:
    i,j=E[e];c=(x[i],y[i])
    if all((c[0]-a)**2+(c[1]-b)**2>30**2 for a,b in seen):
        seen.append(c);print(T[i].tolist(),T[j].tolist(),'turning',wall[e].round(),'range',D[:,e].min(),D[:,e].max())
    if len(seen)==16:break
