"""Takes away every stop within 2 km of 24 places: does the count of residents name it?  python3 ideas/pipes/plant.py ideas/pipes COMMIT country ..."""
import sys,numpy as np; sys.path.insert(0,sys.argv[1]); from walkmeter import *
rng=np.random.default_rng(9)
for k in sys.argv[3:]:
    s=rd(sys.argv[2],f'country-data/{k}/built/stations.bin'); la,lo=s['latitude_e7']/1e7,s['longitude_e7']/1e7; P=[]
    for g in json.loads(sh(sys.argv[2],f'country-data/{k}/tiles/tiles.json'))['groups'].values():
        for p in g['parts']:
            d=rd(sys.argv[2],f"country-data/{k}/tiles/{p['file']}"); n=np.diff(d['access_offsets'].astype(np.int64)); P.append((n,d['access_stations'],d['access_seconds'].astype(int),d['latitude_e7']/1e7,d['longitude_e7']/1e7,d['population'].astype(float)))
    n,st,se,tl,to,pop=[np.concatenate(x) for x in zip(*P)]; own=np.repeat(np.arange(len(n)),n)
    def best(ok): b=np.full(len(n),65535); np.minimum.at(b,own[ok],se[ok]); return b
    b0=best(np.ones(len(st),bool)); sq=square(tl,to); u,r=np.unique(sq,return_inverse=True); res=[]
    for c in rng.choice(len(la),24):
        gone=np.hypot((la-la[c])*111.2,(lo-lo[c])*111.2*np.cos(np.radians(la[c])))<2; b=best(~gone[st]); hit=(b0<65535)&((b==65535)|(b-b0>300)); q=np.bincount(r,pop*hit); res.append((int(gone.sum()),int((pop*hit).sum()),int(q.max())))
    res=np.array(res); big=res[:,1]>=1000; print(k,'24 places without any stop within 2 km; residents hit, middle',int(np.median(res[:,1])),'| 1000 or more hit:',int(big.sum()),'of these named from 1000 in one square:',int((res[big,2]>=1000).sum()),flush=True)
