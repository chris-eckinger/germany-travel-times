import os
import numpy as np,json,shapely
from shapely.geometry import Polygon,MultiPolygon
W=os.environ['WORK']+'/eu/'
j=json.load(open(os.environ['WORK']+'/wa/package/countries-10m.json'));s=j['transform']['scale'];t0=j['transform']['translate']
arcs=[np.cumsum(np.array(a),0)*s+t0 for a in j['arcs']]
ring=lambda r:np.concatenate([(arcs[i] if i>=0 else arcs[~i][::-1])[(1 if k else 0):] for k,i in enumerate(r)])
G={}
for g in j['objects']['countries']['geometries']:
    ps=[g['arcs']] if g['type']=='Polygon' else g['arcs'] if g['type']=='MultiPolygon' else []
    G[g['properties']['name']]=shapely.make_valid(MultiPolygon([Polygon(ring(p[0]),[ring(q) for q in p[1:] if len(ring(q))>3]) for p in ps if len(ring(p[0]))>3]))
z=np.load(W+'places.npz',allow_pickle=True);la,lo=z['la'],z['lo'];own={'Belgium','Czechia','Denmark','Estonia','Finland','France','Germany','United Kingdom','Ireland','Latvia','Lithuania','Luxembourg','Netherlands','Norway','Slovakia','Slovenia','Italy','Spain','Sweden'}
N=[n for n in G if G[n].intersects(shapely.box(-12,34,32,72))];T=shapely.STRtree([G[n] for n in N]);k=T.nearest(shapely.points(lo,la));land=np.array(N,object)[k]
p=np.load(W+'pairs.npz');a,b,m,d=p['a'],p['b'],p['m'],p['d'];ok=np.array([l in own for l in land]);w=ok[a]&ok[b];a,b,m,d=a[w],b[w],m[w],d[w]
y=np.log(m);band=(d//2).astype(int);n=len(la);u=np.zeros(n);v=np.zeros(n);g=np.zeros(21)
key=[tuple(sorted(x)) for x in zip(land[a],land[b])];names=sorted({k for k in key if k[0]!=k[1]});ix={k:i+1 for i,k in enumerate(names)};t=np.array([ix.get(k,0) for k in key]);B=np.zeros(len(names)+1)
mean=lambda i,r,k:np.bincount(i,r,k)/np.maximum(np.bincount(i,minlength=k),1)
def fit(y,a,b,band,t,k,it=300):
    u=np.zeros(n);v=np.zeros(n);g=np.zeros(21);B=np.zeros(k)
    for _ in range(it):
        u=mean(a,y-v[b]-g[band]-B[t],n);v=mean(b,y-u[a]-g[band]-B[t],n);g=mean(band,y-u[a]-v[b]-B[t],21);B=mean(t,y-u[a]-v[b]-g[band],k);B[0]=0
    return B
B=fit(y,a,b,band,t,len(names)+1);walk=d*1040/60;foot=m>=np.minimum(walk,240)-.5
rng=np.random.default_rng(1);cell=(np.floor(la*2)*1000+np.floor(lo*2)).astype(int);_,cell=np.unique(cell,return_inverse=True);pc=cell[a];boots=[]
for _ in range(60):
    c=np.bincount(rng.integers(0,cell.max()+1,cell.max()+1),minlength=cell.max()+1);r=np.repeat(np.arange(len(a)),c[pc]);boots.append(fit(y[r],a[r],b[r],band[r],t[r],len(names)+1,60))
lo_,hi=np.percentile(np.exp(boots)-1,[5,95],axis=0);out=[]
for k,i in ix.items():
    w=t==i;out.append((round(100*(np.exp(B[i])-1)),k[0],k[1],int(w.sum()),round(100*foot[w].mean()),round(100*lo_[i]),round(100*hi[i])))
allb=fit(y,a,b,band,(t>0).astype(int),2);print('all borders',np.exp(allb[1])-1,'pairs',len(m),(t>0).sum())
for r in sorted(out):
    if r[3]>=100:print(r)
json.dump(sorted(out),open(W+'out.json','w'));np.savez(W+'land.npz',land=land.astype(str))
