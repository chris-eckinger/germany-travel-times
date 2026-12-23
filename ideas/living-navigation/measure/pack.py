# the small file for all of Germany's peopled cells, its packed size, and exact results to compare with
from labels import *
import zlib,struct
K,n=int(sys.argv[1]),int(sys.argv[2]); out=sys.argv[3]; first=NA+NT
R,have=rows(); O=overall(R); assert have.all(); A=O[NT:NT+K]; D=A[:,:K]; G,t=fit(A[:,first:],D,n)
# neighbours stand together: order the cells along a space-filling curve
def curve(x,y):
    k=np.zeros(len(x),np.int64)
    for b in range(10): k|=((x>>b)&1)<<(2*b)|((y>>b)&1)<<(2*b+1)
    return k
x=((lo[first:]-5.5)/10*1023).astype(np.int64); y=((la[first:]-47)/8.3*1023).astype(np.int64); o=np.argsort(curve(x,y))
T1=np.minimum(np.round(4*np.sqrt(t[o])),255).astype(np.uint8)          # minutes on a square-root scale: fine when short
back=(T1/4.)**2; print('rounding of added minutes, largest',np.abs(back-t[o])[t[o]<1000].max())
G1=G[o].astype(np.uint16); D1=np.minimum(np.round(D/4),255).astype(np.uint8)
z=lambda b:len(zlib.compress(b,9)); sizes=[z(D1.tobytes()),z((G1&255).astype(np.uint8).T.tobytes()+(G1>>8).astype(np.uint8).T.tobytes()),z(T1.T.tobytes())]
print(K,'landmarks',n,'gateways: packed bytes: table, gateways, minutes',sizes,'sum',sum(sizes))
pop=np.fromfile(S+'/colpop.i32',np.int32)[first:][o]
ex={}; names=[]
json.dump(dict(K=K,n=n,cells=len(o)),open(out+'/head.json','w'))
with open(out+'/map.bin','wb') as f:
    f.write(la[first:][o].astype(np.float32).tobytes()+lo[first:][o].astype(np.float32).tobytes()+D1.tobytes()+G1.T.astype(np.uint16).tobytes()+T1.T.tobytes())
rng=np.random.default_rng(5); sel=rng.choice(NT,6,False)
with open(out+'/exact.bin','wb') as f:
    for s in sel: f.write(O[s,first:][o].astype(np.float32).tobytes())
json.dump([[float(sla[s]),float(slo[s])] for s in sel],open(out+'/places.json','w'))
