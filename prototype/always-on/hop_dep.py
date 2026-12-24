# The station each ride leaves from, for part2.py. python -I hop_dep.py <dump folder> <kind of day>
import numpy as np,sys
d=sys.argv[1]+'/'+sys.argv[2]+'/'
f=np.fromfile(d+'trip_first_station.Int32Array','<i4');h=np.fromfile(d+'trip_hops.Uint16Array','<u2').astype(np.int64);a=np.fromfile(d+'hop_arrival_station.Int32Array','<i4')
s=np.empty(len(a),'<i4');s[1:]=a[:-1];first=np.concatenate([[0],np.cumsum(h)[:-1]]);s[first[h>0]]=f[h>0]
m=np.fromfile(d+'mismatch_hop.Int32Array','<i4');s[m]=np.fromfile(d+'mismatch_station.Int32Array','<i4');s.tofile(d+'hop_dep.i4');print('rides',len(a),'trips',len(f),'mismatches',len(m))
