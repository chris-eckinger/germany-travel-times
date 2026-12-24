import numpy as np,sys
D='work/europe/';R='work/run/';m=np.fromfile(D+'marks-weekday','u1')>0;arr=np.fromfile(D+'weekday/hop_arrival_station.Int32Array','i4');dep=np.fromfile(D+'weekday/hop_dep.i4','i4');n=925369
u=np.zeros(n,bool);u[arr[m]]=True;u[dep[m]]=True;print('table stops',u.sum(),'rides',m.sum())
to=np.fromfile(D+'tile_accessOffsets.Uint32Array','u4').astype('i8');ts=np.fromfile(D+'tile_accessStations.Int32Array','i4');tw=np.fromfile(D+'tile_accessSeconds.Uint16Array','u2')
k=np.flatnonzero(u[ts]);own=np.searchsorted(to,k,'right')-1;o=np.lexsort((tw[k],ts[k]));s,i=np.unique(ts[k][o],return_index=True);at=np.unique(own[o[i]]);print('tiles',len(at))
la=np.fromfile(D+'tile_latitudeE7.Int32Array','i4')/1e7;ln=np.fromfile(D+'tile_longitudeE7.Int32Array','i4')/1e7
for c in 'germany france norway sweden slovenia czechia spain great-britain netherlands'.split():
    z=np.load(R+c+'.npz');W=int(z['wide']);b=(la[at]>z['la'][:W].min()-.3)&(la[at]<z['la'][:W].max()+.3)&(ln[at]>z['ln'][:W].min()-.4)&(ln[at]<z['ln'][:W].max()+.4);a=at[b];np.r_[len(a),a].astype('i4').tofile(R+c+'.stops');np.savez(R+c+'.stops.npz',la=la[a],ln=ln[a]);print(c,len(a))
