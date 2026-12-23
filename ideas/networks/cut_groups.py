# a cut that no walk crosses: stations joined by walks are one point
import sys,numpy as np,pymetis
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
f,count,out=sys.argv[1],int(sys.argv[2]),sys.argv[3];rd=lambda n,k:np.fromfile(f'{f}/{n}',k)
first,hops,to,flags=rd('weekday/trip_first_station.bin','i4'),rd('weekday/trip_hops.bin','u2'),rd('weekday/hop_arrival_station.bin','i4'),rd('weekday/hop_flags.bin','u1')
st=np.r_[0,np.cumsum(hops)[:-1]].astype('i8');o=np.empty_like(to);o[1:]=to[:-1];o[st[hops>0]]=first[hops>0];o[rd('weekday/mismatch_hop.bin','i4')]=rd('weekday/mismatch_station.bin','i4')
off,tg=rd('stations/offsets.i4','i4'),rd('stations/targets.i4','i4');n=len(off)-1;w=np.repeat(np.arange(n),np.diff(off))
k,g=connected_components(coo_matrix((np.ones(len(tg),'i1'),(w,tg)),(n,n)),False);print('stations',n,'groups',k,'largest',np.bincount(g).max(),'rides',len(to))
a,b=g[o],g[to];m=a!=b;m=coo_matrix((np.ones(m.sum()),(a[m],b[m])),(k,k)).tocsr();m=(m+m.T).tocsr();vw=np.bincount(a,minlength=k)+1
_,r=pymetis.part_graph(count,xadj=m.indptr,adjncy=m.indices,eweights=np.minimum(m.data,1e6).astype(int),vweights=vw,recursive=False,options=pymetis.Options(ufactor=600,contig=0,niter=30,ncuts=2))
r=np.asarray(r,'i4')[g];r.tofile(out);print('crossing rides',(r[o]!=r[to]).sum(),'rides per region (thousand)',np.sort(np.bincount(r[o])//1000))
