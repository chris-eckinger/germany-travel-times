# All 16 cities together, by the way to the quickest of them.  python3 other_day_nearest.py <folder as for other_day.py> <folder with the same for Sunday>
import numpy as np,os,sys
S,D=sys.argv[1:3];pop=np.fromfile(S+'/residents.u32',np.uint32);k=np.flatnonzero(pop>0);p=pop[k].astype(float);w=np.zeros(24);w[6:10]=.5;w[10:16]=1/6;w[16:20]=.5;w/=w.sum()
near=np.full(len(k),1e9);sun=near.copy();T=[];U=[]
for f in sorted(os.listdir(D)):
    a=np.fromfile(S+'/from/'+f,np.uint16).reshape(-1,24)[k].astype(np.float32);b=np.fromfile(D+'/'+f,np.uint16).reshape(-1,24)[k].astype(np.float32);T.append(a@w);U.append(b@w)
T=np.array(T);U=np.array(U);la=np.fromfile(S+'/lat.i32',np.int32)[k]/1e7;lo=np.fromfile(S+'/lon.i32',np.int32)[k]/1e7;DE=(la>47.2)&(la<55.1)&(lo>5.8)&(lo<15.1)
i=T.argmin(0);n=np.arange(len(k));a=T[i,n];e=U[i,n]-a
for lo_,hi in ((0,30),(30,60),(60,120),(120,240)):
    m=(a>=lo_)&(a<hi)&DE;g=p[m];x=e[m];o=np.argsort(x);c=np.cumsum(g[o])/g.sum();print(lo_,hi,round(g.sum()/1e6,1),'million, middle',[round(float(x[o][np.searchsorted(c,z)])) for z in (.1,.5,.9,.95)],'over 30:',round(100*g[x>30].sum()/g.sum(),1),'% over 60:',round(100*g[x>60].sum()/g.sum(),1),'%')
