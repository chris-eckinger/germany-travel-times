# partition v2: big connected pieces cut by METIS, small ones join the nearest region. args: name target_hops ufactor
import numpy as np, scipy.sparse as sp, scipy.sparse.csgraph as cg, pymetis, sys
from scipy.spatial import cKDTree
E='../europe/'; name,target,uf=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); seeds=int(sys.argv[4]) if len(sys.argv)>4 else 8
lat=np.fromfile(E+'lat.f8')/1e7; lon=np.fromfile(E+'lon.f8')/1e7; n=len(lat); can=np.fromfile(E+'canonical.i4','<i4')
xyz=np.stack([np.cos(np.radians(lat))*np.cos(np.radians(lon)),np.cos(np.radians(lat))*np.sin(np.radians(lon)),np.sin(np.radians(lat))],1)*6371
arr=np.fromfile(E+'weekday/hop_arrival_station.Int32Array','<i4'); dep=np.fromfile(E+'weekday/hop_dep.i4','<i4'); ok=np.fromfile(E+'weekday/hop_flags.Uint8Array','u1')
th=np.fromfile(E+'weekday/trip_hops.Uint16Array','<u2').astype(np.int64); first=np.concatenate([[0],np.cumsum(th)[:-1]]); al=np.zeros(len(th),bool); al[th>0]=np.bitwise_or.reduceat(ok,first[th>0])>0; trip=np.repeat(np.arange(len(th)),th); ok=al[trip]
a,b=dep[ok],arr[ok]; act=np.bincount(a,minlength=n)+np.bincount(b,minlength=n); act=act/2
fo=np.fromfile(E+'fp_offsets.i4','<i4'); ft=np.fromfile(E+'fp_targets.i4','<i4'); src=np.repeat(np.arange(n),np.diff(fo))
m=a!=b; lo,hi=np.minimum(a[m],b[m]),np.maximum(a[m],b[m]); G=sp.coo_matrix((np.ones(len(lo)),(lo,hi)),shape=(n,n)).tocsr()
f=(act[src]>0)&(act[ft]>0)&(src<ft); G=G+sp.coo_matrix((20+20*(act[src]+act[ft])[f],(src[f],ft[f])),shape=(n,n)).tocsr()
S=(G+G.T).tocsr(); nc,l=cg.connected_components(S,directed=False); size=np.bincount(l,weights=act)
part=np.full(n,-1,np.int32); k=0
for c in np.argsort(-size):
    if size[c]<150000: break
    idx=np.flatnonzero(l==c); kc=max(1,int(round(size[c]/target)))
    if kc>1:
        s=S[idx][:,idx].tocsr(); best=None
        for seed in range(seeds):
            cut,p=pymetis.part_graph(kc,xadj=s.indptr.astype(np.int32),adjncy=s.indices.astype(np.int32),eweights=np.maximum(1,s.data).astype(np.int32),vweights=(act[idx]+1).astype(np.int32),options=pymetis.Options(ufactor=uf,contig=1,seed=seed,ncuts=4,niter=20))
            if best is None or cut<best[0]: best=(cut,np.array(p))
        p=best[1]
    else: p=np.zeros(len(idx),int)
    u,p=np.unique(p,return_inverse=True); part[idx]=p+k; k+=len(u)
known=np.flatnonzero(part>=0); tree=cKDTree(xyz[known]); rest=np.flatnonzero((part<0)&(can==np.arange(n)))
d,i=tree.query(xyz[rest]); part[rest]=np.where(d<150,part[known[i]],-1)
far=np.flatnonzero((part<0)&(can==np.arange(n)))
if len(far): # stand-alone small countries: one region per cluster
    t=cKDTree(xyz[far]); g=t.sparse_distance_matrix(t,60); _,q=cg.connected_components(g,directed=False); part[far]=q+k; k+=q.max()+1
part[part<0]=part[can[part<0]]
# No walk may cross a cut: the station with fewer rides follows the other, until none is left.
rank=np.lexsort((np.arange(n),act)); order=np.empty(n,np.int64); order[rank]=np.arange(n)
for turn in range(200):
    x=np.flatnonzero((part[src]!=part[ft])&(order[src]<order[ft]))
    if not len(x): break
    x=x[np.argsort(order[ft[x]],kind='stable')]; part[src[x]]=part[ft[x]]      # of several neighbours the one with the most rides counts
else: raise SystemExit('walks still cross a cut')
cross=(part[a]!=part[b]); hop=np.bincount(part[a],minlength=k)
fc=part[src]!=part[ft]
print(name,'regions',k,'crossing hops',cross.sum(),'crossing trips',len(np.unique(trip[ok][cross])),'foot',fc.sum(),'hops min/med/max',hop.min(),int(np.median(hop)),hop.max(),flush=True)
part.tofile(E+f'part_{name}.i4')
