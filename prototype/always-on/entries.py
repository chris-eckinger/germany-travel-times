import numpy as np
E='../europe/';p=np.fromfile(E+'part_b.i4','<i4');arr=np.fromfile(E+'weekday/hop_arrival_station.Int32Array','<i4');dep=np.fromfile(E+'weekday/hop_dep.i4','<i4');fl=np.fromfile(E+'weekday/hop_flags.Uint8Array','u1');th=np.fromfile(E+'weekday/trip_hops.Uint16Array','<u2');mo=np.fromfile(E+'weekday/trip_mode.Uint8Array','u1');m=np.repeat(mo,th)
x=(p[arr]!=p[dep])&(fl>0); n=len(p); rail=np.bincount(np.concatenate([arr[x&(m>0)],dep[x&(m>0)]]),minlength=n); bus=np.bincount(np.concatenate([arr[x&(m==0)],dep[x&(m==0)]]),minlength=n); bus[rail>0]=0
a=np.flatnonzero(rail>0); a=a[np.argsort(-rail[a],kind='stable')]; b=np.flatnonzero(bus); b=b[np.argsort(-bus[b],kind='stable')]
print(len(a),len(b),rail[a][[0,100,200,300,400,500]],bus[b][[0,100,300,1000]])
a.astype('<i4').tofile('ent_rail.i4'); np.random.default_rng(1).permutation(b[:1500]).astype('<i4').tofile('ent_bus.i4')
for i in range(0,len(a),100): a[i:i+100].astype('<i4').tofile(f'ent_rail_{i//100}.i4')
