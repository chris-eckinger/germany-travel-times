"""Rides of one weekday with the group each trip belongs to, for knock_out.c.  WORK=<folder with docs/data> FACTS=<folder with germany.tsv.gz> prepare.py <residents per tile, .f32> <tiles.bin> <out folder>
Groups: 1 trains of Deutsche Bahn, 2 other trains, 4 trams and underground, 8 buses, 16 the rest (coaches, ferries, cable cars)."""
import sys,os,gzip,csv,re,struct,numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','planned-changes'));import gaps
s,t,T,a,b,dep,arr,fl=gaps.load('germany');R=list(csv.reader(gzip.open(os.environ['FACTS']+'/germany.tsv.gz','rt'),delimiter='\t',quoting=csv.QUOTE_NONE))[1:]
assert len(R)==len(t['trip_hops']);DB=re.compile(r'\bDB\b|^S-Bahn (Hamburg|Hannover)|^S Bahn Berlin')
g=np.array([(1 if DB.search(r[3]) else 2) if r[4]=='2' else 4 if r[4] in'01' else 16 if r[4]!='3' or 'lix' in r[3] else 8 for r in R],np.int32)
print('trips per group',{k:int((g==k).sum()) for k in(1,2,4,8,16)})
k=(dep>=5*3600)&(dep<27*3600);o=np.lexsort((np.arange(len(T))[k],arr[k],dep[k]))
np.stack([x[k][o].astype(np.int32) for x in(dep,arr,a,b,T,g[T],fl)],1).tofile(sys.argv[3]+'/c.bin')
def table(path):
    B=open(path,'rb').read();O={}
    for i in range(struct.unpack('<I',B[12:16])[0]):
        h=64+40*i;f,l=struct.unpack('<II',B[h+32:h+40]);n=B[h:h+24].split(b'\0')[0].decode('latin1')
        if n.endswith('_e7'):O[n]=np.frombuffer(B,'<i4',l//4,f)/1e7
    return O
q=table(sys.argv[2]);la,lo=q['latitude_e7'],q['longitude_e7'];r=np.fromfile(sys.argv[1],np.float32);assert len(r)==len(la);r=np.maximum(np.nan_to_num(r),0).astype(float);print('residents',r.sum())
K=np.cos(np.radians(51))*111320;P=np.c_[s['longitude_e7']/1e7*K,s['latitude_e7']/1e7*111200];tr=cKDTree(P);n=len(P);rng=np.random.default_rng(3)
pr=tr.query_pairs(500,output_type='ndarray');d=np.linalg.norm(P[pr[:,0]]-P[pr[:,1]],axis=1);w=(d*1.3/1.333+60).astype(np.int32);A=np.r_[pr[:,0],pr[:,1]];B=np.r_[pr[:,1],pr[:,0]];w=np.r_[w,w];o=np.argsort(A,kind='stable')
np.searchsorted(A[o],np.arange(n+1)).astype(np.int32).tofile(sys.argv[3]+'/fi.bin');np.stack([B[o].astype(np.int32),w[o]],1).tofile(sys.argv[3]+'/f.bin')
I=rng.choice(len(r),6000,True,r/r.sum());Q=np.c_[lo[I]*K,la[I]*111200];z=tr.query_ball_point(Q,2000);i=np.cumsum([0]+[len(x) for x in z]).astype(np.int32);i.tofile(sys.argv[3]+'/pi.bin')
np.array([(k,int(np.hypot(*(P[k]-Q[p]))*1.3/1.333)) for p,x in enumerate(z) for k in x],np.int32).tofile(sys.argv[3]+'/p.bin');np.c_[Q,la[I],lo[I]].tofile(sys.argv[3]+'/q.bin');print('places',len(I),'without a stop',(np.diff(i)==0).sum())
