# prep.py OLD NEW : two editions of a country's built timetable (same station order) as input for csa
import sys,numpy as np
from container import read_container
from scipy.spatial import cKDTree
ed=sys.argv[1:3];h,s=read_container(ed[1]+'/stations.bin');print({k:(v.dtype.str,len(v)) if hasattr(v,'dtype') else str(v)[:60] for k,v in s.items()})
la,lo=[s[k].astype(float)/1e7 for k in('latitude_e7','longitude_e7')];N=len(la);np.save('ll.npy',np.c_[la,lo]);cnt=[]
for e in ed:
    for k in('weekday','friday'):
        h,d=read_container(f'{e}/service-day-{k}.bin');L=d['trip_hops'].astype(np.int64);n=L.sum();st=np.r_[0,np.cumsum(L)[:-1]];r=d['hop_ride'].astype(np.int64).copy();w=d['hop_dwell'].astype(np.int64).copy();r[d['long_ride_hop']]=d['long_ride_seconds'];w[d['long_dwell_hop']]=d['long_dwell_seconds'];w[st]=0
        m=np.cumsum(r+w);a=m-np.repeat((m-r-w)[st],L)+np.repeat(d['trip_start_time'].astype(np.int64),L);g=d['hop_arrival_station'].astype(np.int64);f=np.r_[0,g[:-1]];f[st]=d['trip_first_station'];f[d['mismatch_hop']]=d['mismatch_station'];fl=d['hop_flags']
        x=np.c_[np.repeat(np.arange(len(L)),L),f,g,a-r,a,fl&3].astype(np.int32);x[np.lexsort((x[:,4],x[:,3]))].tofile(f'{e}_{k}.con');cnt.append(np.bincount(g[(fl&2)>0],minlength=N));print(e,k,h.get('service_date'),len(L),n)
cnt=np.array(cnt);np.save('cnt.npy',cnt);xy=np.c_[la*110.57,lo*111.32*np.cos(np.radians(51))];p=cKDTree(xy).query_pairs(.3,output_type='ndarray');t=np.ceil(np.hypot(*(xy[p[:,0]]-xy[p[:,1]]).T)*1.33/4.8*3600).astype(int);z=np.r_[np.c_[p,t],np.c_[p[:,::-1],t]];z[np.lexsort((z[:,1],z[:,0]))].astype(np.int32).tofile('walks');print('walks',len(z))
q=np.sqrt(cnt.max(0)*1.);r=np.random.default_rng(5);r.choice(N,60,replace=False,p=q/q.sum()).astype(np.int32).tofile('orig');print(N,file=open('N','w'))
