#   python3 driven.py <cancelled trips too 0/1> <seed> <out.bin> <kinds that run late, e.g. 0123, or - for none> <weekday.bin> <built stations.bin> <pool.npz> <folder prep/>
# Weekday table with a real delay history for every trip (same kind, near, similar length and hour)
import os,sys,numpy as np,importlib.util
from scipy.spatial import cKDTree
KINDS,WEEKDAY,STATIONS,POOL,PREP=sys.argv[4:9];cancel,seed,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
sp=importlib.util.spec_from_file_location('ct',os.path.join(PREP,'container.py'));ct=importlib.util.module_from_spec(sp);sp.loader.exec_module(ct)
_,s=ct.read_container(STATIONS);lat=s['latitude_e7']/1e7;lon=s['longitude_e7']/1e7
h,t=ct.read_container(WEEKDAY);t={k:v.copy() for k,v in t.items()};rng=np.random.default_rng(seed)
n=len(t['trip_hops']);H=t['trip_hops'].astype(np.int64);first=np.r_[0,np.cumsum(H)[:-1]];last=first+H-1;trip=np.repeat(np.arange(n),H)
ride=t['hop_ride'].astype(np.int64);dw=t['hop_dwell'].astype(np.int64);assert len(t['long_ride_hop'])==0 and len(t['mismatch_hop'])==0
cum=np.cumsum(ride+dw);base=(cum[first]-(ride+dw)[first]);arr=cum-base[trip]+t['trip_start_time'][trip];dep=arr-ride
dur=arr[last]-dep[first];cl=np.where(t['trip_mode']==0,0,np.where(t['trip_mode']==1,1,np.where(t['trip_deutschlandticket']==1,2,3)))
print('trips by class',np.bincount(cl),'modes',np.bincount(t['trip_mode']))
a,b=t['trip_first_station'],t['hop_arrival_station'][last];mid=t['hop_arrival_station'][first+H//2]
def feat(la,lo,du,ho,c):
    f=[la*111/30,lo*70/30,np.log2(np.maximum(du,60))/.4]
    if c: f+=[np.cos(ho*np.pi/12)*2,np.sin(ho*np.pi/12)*2]
    return np.column_stack(f)
ONLY=[int(x) for x in KINDS if x!='-']
P=np.load(POOL);prof=np.zeros((n,11),np.float32);gone=np.zeros(n,bool)
for c in range(4):
    p=P[str(c)];q=np.flatnonzero(cl==c);k=cKDTree(feat(*p[:,:4].T,c)).query(feat(lat[mid[q]],lon[mid[q]],dur[q],(dep[first[q]]/3600)%24,c),60,workers=4)[1]
    pick=k[np.arange(len(q)),rng.integers(0,60,len(q))];prof[q]=p[pick,5:];gone[q]=p[pick,4]>0
    if not cancel:   # draw again among those that ran
        for _ in range(40):
            bad=np.flatnonzero(gone[q])
            if not len(bad):break
            pick=k[bad,rng.integers(0,60,len(bad))];prof[q[bad]]=p[pick,5:];gone[q[bad]]=p[pick,4]>0
        gone[q]=False
q=~np.isin(cl,ONLY);prof[q]=0;gone[q]=False
def late(x):
    f=np.clip((x-dep[first][trip])/np.maximum(dur,1)[trip],0,1)*10;i=np.minimum(f.astype(int),9);w=f-i
    return prof[trip,i]*(1-w)+prof[trip,i+1]*w
z=np.empty(2*len(dep));z[0::2]=dep+late(dep);z[1::2]=arr+late(arr);z=np.maximum(np.round(z),0);off=np.repeat(trip,2)*1e6
z=(np.maximum.accumulate(z+off)-off).astype(np.int64);D,A=z[0::2],z[1::2]
R=A-D;S=np.r_[0,D[1:]-A[:-1]];S[first]=0;assert R.min()>=0 and S.min()>=0,(R.min(),S.min());print('longest',R.max(),S.max())
print('mean delay at arrival, by class, min',[round(float((A-arr)[(cl[trip]==c)&~gone[trip]].mean()/60),2) for c in range(4)],'cancelled',[round(float(gone[cl==c].mean()*100),2) for c in range(4)])
t['trip_start_time']=D[first].astype(np.int32);t['hop_ride']=np.minimum(R,65534).astype(np.uint16);t['hop_dwell']=np.minimum(S,65534).astype(np.uint16);t['hop_flags'][gone[trip]]=0
ct.write_container(out,h['content'],t,False,h['service_date'],h['fill_date'],h['train_date'],h['station_count'],h['trip_count'],h['hop_count'])
