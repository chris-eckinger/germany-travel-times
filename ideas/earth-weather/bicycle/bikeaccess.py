# bikeaccess.py: for each of the 60 places, stations with trains within 5 km as the crow flies: ride 15 km/h x 1.3 detour + 4 min for parking and walking in
import sys; from lib import *
v=float(sys.argv[1]);far=float(sys.argv[2]);out=sys.argv[3]
la=get('tiles.bin','latitude_e7',np.int32)/1e7;lo=get('tiles.bin','longitude_e7',np.int32)/1e7;off=get('tiles.bin','access_offsets',np.int32);sta=get('tiles.bin','access_stations',np.int32);sec=get('tiles.bin','access_seconds',np.uint16)
N=get('stations.bin','change_row',np.uint8).size;tile=np.repeat(np.arange(len(off)-1),np.diff(off));o=np.lexsort((sec,sta));u,i=np.unique(sta[o],return_index=True);near=np.full(N,-1);near[u]=tile[o[i]];d0=np.full(N,1e9);d0[u]=sec[o[i]]
L=get('weekday.bin','trip_hops',np.uint16).astype(int);mode=get('weekday.bin','trip_mode',np.uint8);a=get('weekday.bin','hop_arrival_station',np.int32);tr=np.bincount(a[np.repeat(mode>0,L)],minlength=N);print('stations with train calls',(tr>0).sum(),'placed within 5 min of a tile',(d0[tr>0]<300).mean().round(3),'calls by mode',np.bincount(np.repeat(mode,L)))
T=np.where((tr>=10)&(near>=0))[0];f=open(out,'w');c=[]
for p in [int(x) for x in open('rand.txt').read().split()]:
    d=np.hypot((la[near[T]]-la[p])*110.57,(lo[near[T]]-lo[p])*111.32*np.cos(np.radians(la[p])));k=d<far;s=(d[k]*1.3/v*3600+240).astype(int);f.write(f'{p} {k.sum()} '+' '.join(f'{x}:{y}' for x,y in zip(T[k],s))+'\n');c.append((k.sum(),d.min()))
c=np.array(c);print('stations in reach: middle',np.median(c[:,0]),'none',(c[:,0]==0).sum(),'nearest km',np.quantile(c[:,1],[.1,.5,.9]).round(1))
