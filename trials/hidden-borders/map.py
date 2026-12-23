import os  # WORK: folder with the inputs named in the README
# where are the hidden borders? Each border piece between two neighbouring cells gets a cost in minutes; the costs together explain the excess of all pairs whose straight line crosses them (as in travel-time tomography)
import sys,types;exec(open(os.path.dirname(os.path.abspath(__file__))+'/border.py').read().split("if __name__")[0])
from scipy.spatial import Voronoi,Delaunay
from scipy.optimize import lsq_linear
s=d<28;I,J,T,B=i[s],j[s],t[s],band[s];_,_r=fit([dc[s]],I,J,T,B)
# excess against the level of the places and the distance, WITHOUT the county line term
m=len(I);r=np.arange(m);X=sp.csr_matrix((np.ones(3*m),(np.r_[r,r,r],np.r_[I,J,n+B])),(m,n+nb));b=lsqr(X,np.log(T),atol=1e-9,btol=1e-9,iter_lim=800)[0];ex=np.log(T)-X@b
V=Voronoi(np.c_[x,y]);rp=V.ridge_points;rv=np.array(V.ridge_vertices);g=(rv>=0).all(1)&(np.hypot(*(np.c_[x,y][rp[:,0]]-np.c_[x,y][rp[:,1]]).T)<30);rp,rv=rp[g],rv[g];E=shapely.linestrings(V.vertices[rv]);print(len(E),'border pieces')
L=shapely.linestrings(np.stack([np.c_[x[I],y[I]],np.c_[x[J],y[J]]],1));q=shapely.STRtree(E).query(L,'intersects');A=sp.csr_matrix((np.ones(q.shape[1]),(q[0],q[1])),(m,len(E)));used=np.asarray(A.sum(0)).ravel()
# neighbouring pieces alike (weak), all small (weak)
own={}; 
for k,(u,v) in enumerate(rv): own.setdefault(u,[]).append(k);own.setdefault(v,[]).append(k)
pr=np.array([(a,c) for l in own.values() for a in l for c in l if a<c]);S=sp.csr_matrix((np.r_[np.ones(len(pr)),-np.ones(len(pr))],(np.r_[np.arange(len(pr))]*0 if 0 else np.r_[np.arange(len(pr)),np.arange(len(pr))],np.r_[pr[:,0],pr[:,1]])),(len(pr),len(E)))
rng=np.random.default_rng(0);hold=rng.random(m)<.1
def solve(l,k,w):return lsqr(sp.vstack([A[w],l*S,k*sp.eye(len(E))]).tocsr(),np.r_[ex[w],np.zeros(len(pr)+len(E))],atol=1e-7,btol=1e-7,iter_lim=400)[0]
best=None
for l,k in ((.3,.3),(1,.3),(1,1),(3,1),(3,3)):
    z=solve(l,k,~hold);c=1-((ex[hold]-A[hold]@z)**2).sum()/((ex[hold]-ex[hold].mean())**2).sum();print(f'smooth {l} small {k}: explains {c:.3f} of the excess of pairs left out')
    if best is None or c>best[0]:best=(c,l,k)
z=solve(*best[1:],hold|True);z[used<3]=np.nan
np.savez(W+'bar/map.npz',z=z,E=V.vertices[rv],rp=rp,ex=ex,I=I,J=J,T=T,used=used)
cr=C[rp[:,0]]!=C[rp[:,1]];w=np.isfinite(z);print('mean cost of a piece on a county line %.1f %%, elsewhere %.1f %%'%(100*z[w&cr].mean(),100*z[w&~cr].mean()));print('of the 5% highest pieces on county lines:',round(cr[w][z[w]>np.nanquantile(z,.95)].mean(),3),'of all',round(cr[w].mean(),3))
