# season.py: for every tile in Germany, in which hours does something arrive within 15 minutes' walk? (30 hours: 0-29, after midnight counted to the evening before)
import sys
from lib import *
kind=sys.argv[1];f=kind+'.bin';N=get('stations.bin','change_row',np.uint8).size
L=get(f,'trip_hops',np.uint16).astype(np.int64);st=get(f,'trip_start_time',np.int32).astype(np.int64);r=get(f,'hop_ride',np.uint16).astype(np.int64);d=get(f,'hop_dwell',np.uint16).astype(np.int64)
a=get(f,'hop_arrival_station',np.int32);fl=get(f,'hop_flags',np.uint8);first=np.concatenate([[0],np.cumsum(L)[:-1]])
# dwell before the ride (first hop: none expected); check below by the highest value at first hops
c=np.cumsum(r+d);base=np.where(first>0,c[first-1],0);assert len(first)==len(st)
DW=d[first].max();arr=np.repeat(st-base,L)+c-(0 if DW==0 else d)
print(kind,'dwell at first hop max',DW,'last hop max',d[first+L-1].max(),'hours',arr.min()/3600,arr.max()/3600,file=sys.stderr)
ok=(fl&2)>0;h=(arr//3600).astype(int);h=np.clip(h,0,47)
M=np.zeros((N,30),np.uint32);k=ok&(h<30);np.add.at(M,(a[k],h[k]),1)
off=get('tiles.bin','access_offsets',np.int32);sta=get('tiles.bin','access_stations',np.int32);sec=get('tiles.bin','access_seconds',np.uint16)
near=sec<=900;T=len(off)-1;out=np.zeros((T,30),np.uint32);tile=np.repeat(np.arange(T),np.diff(off))
for i in range(30): out[:,i]=np.bincount(tile[near],M[sta[near],i],T)
np.save(kind+'.npy',np.minimum(out,65535).astype(np.uint16))
