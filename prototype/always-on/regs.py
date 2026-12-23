import numpy as np,json,sys
E='../europe/';k=int(sys.argv[1]);p=np.fromfile(E+f'part{k}.i4','<i4');lat=np.fromfile(E+'lat.f8')/1e7;lon=np.fromfile(E+'lon.f8')/1e7
arr=np.fromfile(E+'weekday/hop_arrival_station.Int32Array','<i4');dep=np.fromfile(E+'weekday/hop_dep.i4','<i4');ok=np.fromfile(E+'weekday/hop_flags.Uint8Array','u1')>0
act=np.bincount(dep[ok],minlength=len(p));m=json.load(open(E+'meta.json'));offs=[x['offset'] for x in m['parts']]+[len(p)]
c=np.searchsorted(offs,np.arange(len(p)),side='right')-1
import scipy.sparse as sp,scipy.sparse.csgraph as cg
i=ok&(p[dep]==p[arr]);G=sp.coo_matrix((np.ones(i.sum()),(dep[i],arr[i])),shape=(len(p),)*2).tocsr();_,l=cg.connected_components(G,directed=False)
out=ok&(p[dep]!=p[arr])
for r in range(k):
    s=np.flatnonzero((p==r)&(act>0));w=act[s];cl=np.bincount(l[s],weights=w);top=np.sort(cl)[::-1][:4]/w.sum()
    cs=np.bincount(c[s],weights=w)/w.sum();q=np.argsort(-cs)[:2]
    a=np.argmax(w)
    print(r,'hops',w.sum(),'exits/day',(out&(p[dep]==r)).sum(),'pieces',[f'{x:.2f}' for x in top],[(m['parts'][z]['key'],round(cs[z],2)) for z in q if cs[z]>0],'lat %.1f..%.1f lon %.1f..%.1f'%tuple(np.concatenate([np.percentile(lat[s],[5,95]),np.percentile(lon[s],[5,95])])))
