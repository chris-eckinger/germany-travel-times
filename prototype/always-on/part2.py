# partition v2: big connected pieces cut by METIS, small ones join the nearest region. args: name target_hops ufactor [seeds] [ufactor for the British Isles]
# Stations joined by walks are one point for METIS. The British Isles are cut by themselves: London needs a larger region than the rest.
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
# Around cities whose dense timetables may come as a set of their own (the stations' country, latitude, longitude, km) everything stays in one region: the set is searched together
# with the regions its walks lead to. By place alone, so that these files are the same with and without a set.
import json; parts=json.load(open(E+'meta.json'))['parts']; off=[x['offset'] for x in parts]; keys=[x['key'] for x in parts]; country=np.searchsorted(off,np.arange(n),side='right')-1; near=[(src,ft)]
for key,x,y,km in [('france',48.857,2.35,135),('france',45.76,4.84,70)]:
    if key in keys: q=np.flatnonzero((country==keys.index(key))&(111.2*np.hypot(lat-x,(lon-y)*np.cos(np.radians(x)))<km)); near.append((q[:-1],q[1:]))
rows,columns=(np.concatenate(z) for z in zip(*near)); _,group=cg.connected_components(sp.coo_matrix((np.ones(len(rows)),(rows,columns)),shape=(n,n)),directed=False)
N=n; full_act=act; ng=group.max()+1; M=sp.coo_matrix((np.ones(n),(np.arange(n),group)),shape=(n,ng)).tocsr(); G=(M.T@G@M).tocsr(); G.setdiag(0); G.eliminate_zeros(); act=np.bincount(group,weights=act,minlength=ng); n=ng
S=(G+G.T).tocsr(); c=country
isles=np.zeros(n,bool); isles[group[np.isin(c,[i for i,x in enumerate(keys) if x in ('great-britain','ireland')])]]=True
C=S.tocoo(); q=isles[C.row]==isles[C.col]; nc,l=cg.connected_components(sp.coo_matrix((C.data[q],(C.row[q],C.col[q])),shape=(n,n)),directed=False); size=np.bincount(l,weights=act)
UF={True:int(sys.argv[5]) if len(sys.argv)>5 else 2500,False:uf}
part=np.full(n,-1,np.int32); k=0
for c in np.argsort(-size):
    if size[c]<150000: break
    idx=np.flatnonzero(l==c); kc=max(1,int(round(size[c]/target)))
    if kc>1:
        s=S[idx][:,idx].tocsr(); best=None
        for seed in range(seeds):
            cut,p=pymetis.part_graph(kc,xadj=s.indptr.astype(np.int32),adjncy=s.indices.astype(np.int32),eweights=np.maximum(1,s.data).astype(np.int32),vweights=(act[idx]+1).astype(np.int32),options=pymetis.Options(ufactor=UF[bool(isles[idx[0]])],contig=1,seed=seed,ncuts=4,niter=20))
            if best is None or cut<best[0]: best=(cut,np.array(p))
        p=best[1]
    else: p=np.zeros(len(idx),int)
    u,p=np.unique(p,return_inverse=True); part[idx]=p+k; k+=len(u)
part=part[group]; n=N; act=full_act
known=np.flatnonzero(part>=0); tree=cKDTree(xyz[known]); rest=np.flatnonzero((part<0)&(can==np.arange(n)))
d,i=tree.query(xyz[rest]); part[rest]=np.where(d<150,part[known[i]],-1)
far=np.flatnonzero((part<0)&(can==np.arange(n)))
if len(far): # stand-alone small countries: one region per cluster
    t=cKDTree(xyz[far]); g=t.sparse_distance_matrix(t,60); _,q=cg.connected_components(g,directed=False); part[far]=q+k; k+=q.max()+1
part[part<0]=part[can[part<0]]
# No walk may cross a cut: stations connected by walks form a group, and a group that is cut moves as a whole into the region where most of its rides are.
_,group=cg.connected_components(sp.coo_matrix((np.ones(len(src)),(src,ft)),shape=(n,n)),directed=False)
torn=np.zeros(group.max()+1,bool); torn[group[src[part[src]!=part[ft]]]]=True; x=np.flatnonzero(torn[group]); before=part.copy()
if len(x):
    key=group[x].astype(np.int64)*k+part[x]; u,at=np.unique(key,return_inverse=True); rides=np.bincount(at,weights=act[x]+1e-6)
    best=np.lexsort((-rides,u//k)); first_of=np.r_[True,np.diff((u//k)[best])>0]; home=np.zeros(len(torn),np.int64); home[(u//k)[best][first_of]]=(u%k)[best][first_of]; part[x]=home[group[x]]
print('groups cut',torn.sum(),'stations in them',len(x),'moved',(part!=before).sum(),'largest group',np.bincount(group).max())
_,part=np.unique(part,return_inverse=True); part=part.astype(np.int32); k=part.max()+1             # a region may have lost its last station
if (part[src]!=part[ft]).any(): raise SystemExit('a walk crosses a cut')
if np.bincount(part).max()>1000000: raise SystemExit('a region has more than 1,000,000 stations: one engine holds 1,048,576, crossings included')
if k>255: raise SystemExit('more than 255 regions: the page numbers them with 8 bits')
cross=(part[a]!=part[b]); hop=np.bincount(part[a],minlength=k)
fc=part[src]!=part[ft]
print(name,'regions',k,'crossing hops',cross.sum(),'crossing trips',len(np.unique(trip[ok][cross])),'foot',fc.sum(),'hops min/med/max',hop.min(),int(np.median(hop)),hop.max(),flush=True)
part.tofile(E+f'part_{name}.i4')
