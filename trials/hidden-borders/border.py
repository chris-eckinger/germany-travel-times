import os  # WORK: folder with the inputs named in the README
# do county and state lines cost travel time, at the same distance and with each place's own level taken out?
import json,sys,numpy as np,scipy.sparse as sp,shapely
from scipy.sparse.linalg import lsqr
W=os.environ['WORK']+'/';P=np.load(W+'bar/places.npz');la,lo=P['la'],P['lo'];n=len(la)
D=np.full((n,n),np.nan,np.float32)   # D[place,tile] = from tile to place
for k in range(4):
    m=np.fromfile(f'{W}bar/m{k}.exact.bin','<u2');r=len(m)//n;D[k::4][:r]=m[:r*n].reshape(r,n)
D[D>=1440]=np.nan
done=np.isfinite(D).any(1);print('places done',done.sum(),'of',n)
nuts=json.load(open(W+'bar/geo/NUTS_RG_01M_2024_4326_LEVL_3.geojson'));de=[f for f in nuts['features'] if f['properties']['CNTR_CODE']=='DE']
G=np.array([shapely.geometry.shape(f['geometry']) for f in de]);ids=np.array([f['properties']['NUTS_ID'] for f in de]);name=np.array([f['properties']['NAME_LATN'] for f in de]);town=np.array(['Kreisfreie Stadt' in x or 'Stadtkreis' in x for x in name]);print(len(G),'counties,',town.sum(),'towns of their own')
tree=shapely.STRtree(G)
def county(x,y):
    c=np.full(len(x),-1);q=tree.query(shapely.points(x,y),'within');c[q[0]]=q[1];return c
C=county(lo,la);print('outside',(C<0).sum())
x=lo*np.cos(np.radians(51))*111.32;y=la*111.2
i,j=np.nonzero(np.triu(np.hypot(x[:,None]-x,y[:,None]-y)<40,1));d=np.hypot(x[i]-x[j],y[i]-y[j])
t=np.nanmean([D[i,j],D[j,i]],0);ok=np.isfinite(t)&(d>4)&(C[i]>=0)&(C[j]>=0);i,j,d,t=i[ok],j[ok],d[ok],t[ok];print(len(i),'pairs')
land=np.array([s[:3] for s in ids]);band=(d//2).astype(int);nb=band.max()+1
def fit(kinds,i=i,j=j,t=t,band=band):
    m=len(i);r=np.arange(m);X=sp.hstack([sp.csr_matrix((np.ones(2*m),(np.r_[r,r],np.r_[i,j])),(m,n)),sp.csr_matrix((np.ones(m),(r,band)),(m,nb))]+[sp.csr_matrix(k.astype(float)[:,None]) for k in kinds]).tocsr()
    b=lsqr(X,np.log(t),atol=1e-9,btol=1e-9,iter_lim=600)[0];return np.exp(b[-len(kinds):])*100-100,np.log(t)-X@b
dc=C[i]!=C[j];ds=dc&(land[C[i]]!=land[C[j]]);tw=dc&(town[C[i]]|town[C[j]])
if __name__=='__main__':
    for lo_,hi in ((4,40),(4,12),(12,20),(20,40)):
        s=(d>=lo_)&(d<hi);print(f'{lo_}-{hi} km, {s.sum()} pairs: ',end='')
        e,_=fit([dc[s]&~ds[s]&~tw[s],ds[s]&~tw[s],tw[s]],i[s],j[s],t[s],band[s]);print('longer by percent: county line within a state %.1f, state line %.1f, line round a town of its own %.1f'%tuple(e))
    s=(d<20);real,_=fit([dc[s]],i[s],j[s],t[s],band[s]);print('any line, under 20 km: %.1f %%'%real[0])
    rng=np.random.default_rng(1);out=[];X0,Y0=x.mean(),y.mean()
    for k in range(40):
        a=rng.uniform(0,2*np.pi);sx,sy=rng.uniform(-60,60,2);px=(x-X0)*np.cos(a)-(y-Y0)*np.sin(a)+X0+sx;py=(x-X0)*np.sin(a)+(y-Y0)*np.cos(a)+Y0+sy
        c=county(px/np.cos(np.radians(51))/111.32,py/111.2);q=s&(c[i]>=0)&(c[j]>=0);f=c[i]!=c[j];out.append(fit([f[q]],i[q],j[q],t[q],band[q])[0][0])
    out=np.array(out);print('40 turned and shifted maps: middle %.1f, from %.1f to %.1f'%(np.median(out),out.min(),out.max()))
