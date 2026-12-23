import sys,os,glob,numpy as np
W=os.environ['WORK']+'/';sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','prep'))
from container import read_container
from scipy.spatial import cKDTree
P=np.load('P.npy');s=read_container(glob.glob(W+'docs/data/stations.*')[0])[1];f=np.radians(np.median(s['latitude_e7']/1e7))
p=[read_container(x)[1] for x in sorted(glob.glob(W+'ac/coarse/tiles-0*'))];la=np.concatenate([q['latitude_e7'] for q in p])/1e7;lo=np.concatenate([q['longitude_e7'] for q in p])/1e7;pop=read_container(W+'ac/pop.bin')[1]['population'].astype(float)
served=np.zeros(len(P),bool);h=np.fromfile('hops.bin',np.int32).reshape(-1,8);served[h[:,2]]=1;served[h[:,3]]=1;ok=np.flatnonzero(served)
d,i=cKDTree(P[ok]).query(np.c_[la*111195,lo*111195*np.cos(f)]);n=d<1500;w=np.zeros(len(P),np.float32);np.add.at(w,ok[i[n]],pop[n]);w.tofile('weight.bin');print('served',len(ok),'residents',int(pop.sum()),'given to a station',int(w.sum()),'stations with residents',(w>0).sum())
