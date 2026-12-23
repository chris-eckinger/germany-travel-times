# in: all.npz. out: codec.in = coarse tiles with split marks, lists in canonical order (seconds, station)
import numpy as np,sys; D=__import__('os').environ['D']+'/'; sys.path.insert(0,'prep'); from container import read_container
z=np.load(D+'all.npz'); st=read_container(D+'t/stations.bin')[1]
ch=(z['c_h3_high'].astype(np.uint64)<<np.uint64(32))|z['c_h3_low']; sh=((z['s_h3_high'].astype(np.uint64)<<np.uint64(32))|z['s_h3_low'])[::7]
par=(sh & ~(np.uint64(15)<<np.uint64(52)))|(np.uint64(8)<<np.uint64(52))|(np.uint64(7)<<np.uint64(18)); idx=np.searchsorted(ch,par); split=np.zeros(len(ch),'<i4'); split[idx]=1
assert (np.diff(idx)>0).all()
f=open(D+'codec.in','wb'); np.array([len(ch),len(sh),len(st['latitude_e7']),0],'<i4').tofile(f); split.tofile(f); st['latitude_e7'].astype('<i4').tofile(f); st['longitude_e7'].astype('<i4').tofile(f)
for g in 'cs':
    n=z[g+'_n']; own=np.repeat(np.arange(len(n)),n); s,t=z[g+'_access_stations'],z[g+'_access_seconds']; o=np.lexsort((s,t,own))
    z[g+'_latitude_e7'].astype('<i4').tofile(f); z[g+'_longitude_e7'].astype('<i4').tofile(f); z[g+'_off'].astype('<i4').tofile(f); s[o].astype('<i4').tofile(f); t[o].astype('<i4').tofile(f)
print(split.sum(),st['latitude_e7'].dtype,(np.diff(z['c_h3_low'][:9])))
