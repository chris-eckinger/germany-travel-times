import os  # WORK: folder with the inputs named in the README
# one tile per 9 km cell: where most people live
import sys,numpy as np
W=os.environ['WORK']+'/';sys.path.insert(0,W+'cr/prep')
from container import read_container
_,s=read_container(W+'ger/built/stations.bin');_,t=read_container(W+'ger/new/tiles.bin');print(list(t))
res=np.fromfile(W+'nb/resid.f32','<f4');o=t['access_offsets'];n=len(o)-1;ok=np.diff(o)>0
if 'latitude_e7' in t: la,lo=t['latitude_e7']/1e7,t['longitude_e7']/1e7
else:
    f=np.zeros(n,int);f[ok]=t['access_stations'][o[:-1][ok]];la=np.where(ok,s['latitude_e7'][f]/1e7,0);lo=np.where(ok,s['longitude_e7'][f]/1e7,0)
K=9.;cx=np.floor((lo-5)*70.2/K).astype(int);cy=np.floor((la-47)*111.2/K).astype(int);c=cx*1000+cy
# residents within ~1 km: sum over 1 km cells
fine=np.floor(lo*70.2).astype(int)*100000+np.floor(la*111.2).astype(int);u,i=np.unique(fine,return_inverse=True);dens=np.bincount(i,res)[i]
score=np.where(ok&(la>47)&(res>0),dens+res/1e4,-1);q=np.lexsort((-score,c));q=q[score[q]>0];_,k=np.unique(c[q],return_index=True);p=q[k];cell=np.bincount(np.unique(c,return_inverse=True)[1],res)
p=p[dens[p]>=100];print(len(p),'cells')
np.savez(W+'bar/places.npz',tile=p,la=la[p],lo=lo[p],dens=dens[p]);p.astype('<i4').tofile(W+'bar/places.i4')
