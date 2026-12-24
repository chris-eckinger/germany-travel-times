# compare.py : the map engine against the plain search of second.c at 4,000 homes drawn by residents
import sys;sys.path.insert(0,'../season');import lib,numpy as np
from scipy.spatial import cKDTree
ll=np.load('../upd/four/rep/m.npz',allow_pickle=True)['ll'][:247160];S=np.fromfile('sec','<f4').reshape(-1,16)[:247160]
la=lib.get('tiles.bin','latitude_e7','<i4')/1e7;lo=lib.get('tiles.bin','longitude_e7','<i4')/1e7;p=np.fromfile('../eof/pop.bin','<f4')
X=lambda a,b:np.c_[a*111.2,b*111.2*np.cos(np.radians(a))];H=np.random.default_rng(5).choice(len(p),4000,p=p/p.sum());n=np.load('n.npy')[H]
t=cKDTree(ll*[111.2,69.9]);q=np.c_[la[H]*111.2,lo[H]*69.9];b=np.fromfile('h01','<u2').reshape(-1,24)[H].astype(float)
for R in(1,2,3):
    s=np.full((len(H),16),540.)
    for a,i in enumerate(t.query_ball_point(q,R)):
        if i: i=np.array(i);w=np.hypot(*(ll[i]*[111.2,69.9]-q[a]).T)*1.3/4.5*60;s[a]=np.minimum(540,(S[i]+w[:,None]).min(0))
    d=s[:,:10].mean(1);sl=s[:,10:]-d[:,None]>30;m=np.full(len(H),24)
    for h in range(5,-1,-1): m[(m==(24 if h==5 else 19+h))&sl[:,h]]=18+h
    d2=b[:,8:18].mean(1);print('walk up to',R,'km: by day, difference',np.percentile(d-d2,[10,25,50,75,90]).round(),'same hour %.0f%% within one hour %.0f%%'%(100*(m==n).mean(),100*(abs(m-n)<=1).mean()),'shares engine',[round(100*(n==h).mean()) for h in range(18,25)],'second',[round(100*(m==h).mean()) for h in range(18,25)])
