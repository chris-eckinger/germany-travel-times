"""walk.py SCRATCH: per country, how long the walk from a large tile to its nearest stop is, and how the average grows with it."""
import numpy as np,json,sys
S=sys.argv[1]+'/';D=S+'sc/europe/';f=lambda n,t:np.fromfile(D+n,t);a=np.load(S+'ea/large.npy');o=f('tile_accessOffsets.Uint32Array','u4').astype('i8');sec=f('tile_accessSeconds.Uint16Array','u2');st=f('tile_accessStations.Int32Array','i4');land=np.load(S+'ea/large_land.npy');cap=np.load(S+'rk/cap.npy');m=np.load(S+'rk/mean.npy');pop=f('tile_population.Uint32Array','u4');P=json.load(open(D+'meta.json'))['parts']
n=o[a+1]-o[a];w=np.full(len(a),np.nan);i=np.flatnonzero(n>0);w[i]=[sec[o[t]:o[t+1]].min()/60 for t in a[i]]
print(json.dumps(P[20])[:300],sec.max())
for c,p in enumerate(P):
    k=(land==c)&(n>0);print(f"{p['key']:22} stops {p.get('stations','?'):>7} tiles {k.sum():7} walk to the nearest stop, min 50/90/99%: {np.percentile(w[k],[50,90,99]).round()}  over 2 h {np.mean(w[k]>120):.0%}  over 4 h {np.mean(w[k]>240):.0%}")
k=(land==20)&(cap<.995);b=(cap>=.995)&(land==20);print('Spain: brown tiles',b.sum(),'walk of these',np.percentile(w[b&(n>0)],[10,50,90]).round())
la=f('tile_latitudeE7.Int32Array','i4')[a]/1e7;lo=f('tile_longitudeE7.Int32Array','i4')[a]/1e7
d=np.hypot((la-40.0349)*111.2,(lo+2.1444)*85.2)          # around the high-speed station of Cuenca
for r in (0,10,20,30,40,50,60,70):
    q=(d>=r)&(d<r+5)&k;print('Cuenca',r,'km: average',round(m[q].mean()/60,2) if q.any() else '-','h, walk to the nearest stop',round(np.nanmedian(w[q])) if q.any() else '-','min')
