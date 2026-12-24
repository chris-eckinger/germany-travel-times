# tiles.py : read by pick.py and north.py. 12,000 tiles per country with at least 20 residents' worth of stops, and the reading of results
import numpy as np
of=np.r_[0,np.cumsum(m['ln'])];r0=np.random.default_rng(1);tar=np.sort(np.r_[[r0.choice(np.flatnonzero((m['ln']>0)&(m['co']==i)),12000,replace=False) for i in(0,1)]].ravel())
ln=m['ln'][tar];AO=np.r_[0,np.cumsum(ln)[:-1]];ix=np.repeat(of[tar],ln)+np.arange(ln.sum())-np.repeat(AO,ln);AS=m['st'][ix];AC=(m['sc'][ix]/60).astype('f4');co=m['co'][tar]
a_=np.radians(np.c_[m['la'][tar],m['lo'][tar]]);xt=6371*np.c_[np.cos(a_[:,0])*np.cos(a_[:,1]),np.cos(a_[:,0])*np.sin(a_[:,1]),np.sin(a_[:,0])]
def read(f,o,G):
    ds=[np.memmap(f'{W}/{f}_{p}','<f4','r').reshape(-1,N,2) for p in range(4)];T=np.empty((len(o),len(G)),'f4');Y=np.empty((len(o),len(tar)),'f4')
    for k in range(len(o)): v=np.array(ds[k%4][k//4][:,0]);v=np.where(v>=0,v,np.inf);v[o[k]]=0;T[k]=v[G];Y[k]=np.minimum.reduceat(v[AS]+AC,AO)
    T[~np.isfinite(T)]=np.nan;Y[~np.isfinite(Y)]=np.nan;return T,Y
