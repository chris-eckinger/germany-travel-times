import re,pickle,time,subprocess,numpy as np,sys
from scipy.spatial import cKDTree
src=open('lab/summits.py').read().split("xy=np.c_")[0];sys.argv=['x','wt/launch/docs/data/stations.d4ba85e360.bin'];exec(src)
xy=np.c_[(la)*111.2,lo*111.3*np.cos(np.radians(51))];A=pickle.load(open('lab/summits.pkl','rb'));r=np.random.default_rng(1).integers(0,n,20000)
good=lambda s,lim:s[(s[:,1]<9e8)&(s[:,1]>=lim)&(s[:,2]>=50),0].astype(int)
for nm in ('Berlin','three cities'):
    a=good(A[nm,'00'][1],30)
    for o in ('01','30'):
        y=good(A[nm,o][1],18);T=cKDTree(xy[y])
        print(nm,o,'30+ min, 50+ tiles, no islands:',len(a),'| still within 3 km',round(100*np.mean(T.query(xy[a])[0]<3)),'% | random tile',round(100*np.mean(T.query(xy[r])[0]<3)),'% | within 1 km',round(100*np.mean(T.query(xy[a])[0]<1)),'% random',round(100*np.mean(T.query(xy[r])[0]<1)),'%')
b=good(A['Berlin','00'][1],30);c=good(A['three cities','00'][1],30);print('Berlin against three cities within 1 km',round(100*np.mean(cKDTree(xy[c]).query(xy[b])[0]<1)),'%')
v=A['Berlin','00'][0].astype('f4');t=time.time();o=np.argsort(v,kind='stable').astype('<i4');print('sort',round(time.time()-t,2));v.tofile('lab/w_v');o.tofile('lab/w_o')
