# Areas that are nearly equally good for a group, and how differently they treat its members.   D=<folder of point 2> python3 equal.py
from lib import *; from scipy.spatial import cKDTree; from scipy.sparse.csgraph import connected_components
R,_=rows(); O=overall(R); pop=np.fromfile(S+'/colpop.i32','<i4'); X=np.c_[la*111.2,lo*111.2*np.cos(np.radians(51))]; ok=np.flatnonzero(pop>0)
esn=np.argsort(-0*np.arange(NA))[:NA]+NT; rng=np.random.default_rng(4)
def areas(idx,r=6):
    pr=cKDTree(X[idx]).query_pairs(r,output_type='ndarray'); from scipy.sparse import coo_matrix
    return connected_components(coo_matrix((np.ones(len(pr)),(pr[:,0],pr[:,1])),(len(idx),)*2))[1]
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1439.99])
def fair(t): n=len(t); w=(2*np.arange(n)+1)/n**2; return (np.sort(t,0)*w[:,None]).sum(0)
def second(c,f,far=50):
    t=O[c][:,ok].astype(float); a=f(t); near=np.flatnonzero(a<=a.min()+10); lab=areas(ok[near])
    best=sorted((near[lab==k][a[near[lab==k]].argmin()] for k in range(lab.max()+1)),key=lambda j:a[j]); T=t[:,best]
    d=km(la[ok[best]],lo[ok[best]],la[ok[best[0]]],lo[ok[best[0]]]); return a[best],T,d,ok[best],t
if __name__=='__main__':
  for name,pool in (('homes anywhere',np.arange(NT)),('big stations',esn)):
    for n in (2,3,5):
      rng=np.random.default_rng(4); r=[]; same=[]; more=[]; less=[]; lon=[]
      for _ in range(300):
        c=rng.choice(pool,n,False); a,T,d,_,_=second(c,fair); w=np.flatnonzero(d>50); r.append(len(w)>0)
        for j in w[:1]:
            same.append(np.digitize(a[j],B)==np.digitize(a[0],B)); D=T[:,j]-T[:,0]; more.append(D.max()); less.append(-D.min()); lon.append(T[:,j].max()-T[:,0].max())
      m=np.median; print(f'{name:15s}{n}: short and fair, other area over 50 km away {100*np.mean(r):.0f}%, same colour {100*np.mean(same):.0f}%; one person {m(more):.0f} min longer, another {m(less):.0f} shorter; longest trip differs by {m(np.abs(lon)):.0f}; both over 30 min: {100*np.mean((np.array(more)>30)&(np.array(less)>30)):.0f}%')
  # within the best colour step: how differently do its areas (6 km apart or more) treat the people?
  for name,pool in (('homes anywhere',np.arange(NT)),('big stations',esn)):
    for n in (2,3,5):
      rng=np.random.default_rng(4); sw=[];wd=[];cells=[]
      for _ in range(200):
          t=O[rng.choice(pool,n,False)][:,ok].astype(float); v=fair(t); s=np.digitize(v,B); m=np.flatnonzero(s==s.min()); b=m[v[m].argmin()]; D=t[:,m]-t[:,[b]]; cells.append(len(m)); g=-D.min(0); l=D.max(0); w=pop[ok][m]; w=w/w.sum(); sw.append(w[(g>30)&(l>30)].sum()); wd.append(len(np.unique(t[:,m].argmax(0))))
      print(f'{name:15s}{n}: cells in the best colour {np.median(cells):.0f}; residents there for whom one person gains and another loses over 30 min against the best cell: {100*np.mean(sw):.0f}%; different people travel longest within it: {100*np.mean(np.array(wd)>1):.0f}% of groups')
