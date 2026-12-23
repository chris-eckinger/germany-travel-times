import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,struct
from rails import container,station_places
g=container('../in/weekday.bin'); first,hops,m=g('trip_first_station','<i4'),g('trip_hops','<u2'),g('trip_mode','u1'); arr=g('hop_arrival_station','<i4')
NS=len(container('../in/stations.bin')('change_row','u1'))
use=np.zeros(NS,int); rail=np.repeat(m>0,hops); np.add.at(use,arr[rail],1); np.add.at(use,first[m>0],1)
A,O=station_places('../in'); A=np.r_[A,np.full(max(0,NS-len(A)),np.nan)]; O=np.r_[O,np.full(NS-len(O),np.nan)]
rs=np.flatnonzero((use>=10)&~np.isnan(A[:NS])); x=np.c_[A[rs]*111.2,O[rs]*111.2*np.cos(np.radians(A[rs]))]
from scipy.spatial import cKDTree; from scipy.sparse.csgraph import connected_components; from scipy.sparse import coo_matrix
pr=cKDTree(x).query_pairs(.35,output_type='ndarray'); n,lab=connected_components(coo_matrix((np.ones(len(pr)),(pr[:,0],pr[:,1])),(len(rs),len(rs))))
G=np.full(NS,-1,'<i4'); G[rs]=lab; G.tofile('group.i32'); print(NS,'stations',len(rs),'with trains',n,'groups; largest group',np.bincount(lab).max())
np.save('gpos.npy',np.array([[A[rs][lab==k].mean(),O[rs][lab==k].mean()] for k in range(n)]))
c=np.fromfile('../de2/cols.i32','<i4'); c.tofile('cols.i32')
rng=np.random.default_rng(11); p=np.fromfile('../de2/colpop.i32','<i4').clip(0).astype(float); la=np.fromfile('../de2/collat.i32','<i4')/1e7; lo=np.fromfile('../de2/collon.i32','<i4')/1e7
P=[]                                        # pairs of places to reach, drawn by residents, 15 to 80 km apart
while len(P)<40:
    a,b=rng.choice(len(c),2,p=p/p.sum()); d=np.hypot((la[a]-la[b])*111.2,(lo[a]-lo[b])*111.2*np.cos(np.radians(la[a])))
    if 15<d<80: P.append((a,b))
P=np.array(P); np.save('pairs.npy',P); np.c_[c[P.ravel()],np.full(80,-1)].astype('<i4').tofile('jobs0.i32')
