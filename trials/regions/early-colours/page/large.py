"""large.py DATA INDEX OUT RUN: the large tiles in the page's order (by region, then place in it), and 48 places per country to learn from, none next to a judged one."""
import numpy as np,json,sys
D,I,O,R=[x.rstrip('/')+'/' if i!=1 else x for i,x in enumerate(sys.argv[1:5])]
f=lambda n,t:np.fromfile(D+n,t);hi,lo=f('tile_high.Uint32Array','u4'),f('tile_low.Uint32Array','u4');la,ln=f('tile_latitudeE7.Int32Array','i4')/1e7,f('tile_longitudeE7.Int32Array','i4')/1e7;pop=f('tile_population.Uint32Array','u4').astype(float);to=f('tile_accessOffsets.Uint32Array','u4').astype('i8');ts=f('tile_accessStations.Int32Array','i4')
ix=json.load(open(I));cells=[r['cell'] for r in ix['regions']];key={int(c[:-8],16)&0x000FFFF0:i for i,c in enumerate(cells)}
k=hi&0x000FFFF0;u,inv=np.unique(k,return_inverse=True);reg=np.array([key.get(int(x),-1) for x in u])[inv];pos=((hi&0xF).astype('i8')<<14)|(lo>>18)
print('regions of the page',len(cells),'of the data',len(u),'tiles without a region',(reg<0).sum());o=np.lexsort((pos,reg));o=o[reg[o]>=0]
r7=reg[o].astype('i8')<<12|pos[o]>>6;first=np.r_[True,r7[1:]!=r7[:-1]];a=o[first];np.save(O+'large.npy',a);np.save(O+'large_region.npy',reg[a]);cnt=np.bincount(reg[a],minlength=len(cells))
r0=ix['regions'][next(i for i,r in enumerate(ix['regions']) if r.get('tiles'))];print('example of the index',str(r0)[:600]);print('large tiles',len(a),'in the first regions',cnt[:12])
stop=np.diff(to)>0;fs=np.full(len(la),-1);fs[stop]=ts[to[:-1][stop]];P=json.load(open(D+'meta.json'))['parts'];land=np.where(stop,np.searchsorted([p['offset'] for p in P],fs,'right')-1,-1);np.save(O+'large_land.npy',land[a])
judged=np.concatenate([np.fromfile(R+k+'.places','i4')[1:73] for k in 'germany france norway sweden slovenia'.split()]);r=np.random.default_rng(21);out=[]
for c,p in enumerate(P):
    x=np.flatnonzero(land==c);g=111*np.cos(np.radians(la[x].mean()));near=judged[land[judged]==c]
    if len(near):x=x[np.min([np.hypot((la[x]-la[j])*111,(ln[x]-ln[j])*g) for j in near],0)>2]
    q=np.unique(np.c_[la[x]*111//12,ln[x]*g//12].astype(int),axis=0,return_inverse=True)[1].ravel();best=np.argsort(-np.bincount(q,pop[x]))[:24];city=[x[q==z][pop[x][q==z].argmax()] for z in best];out.append(np.r_[city,r.choice(x,48-len(city),replace=False)])
out=np.array(out).T.ravel();np.r_[len(out),out].astype('i4').tofile(O+'learn.places');np.r_[len(judged),judged].astype('i4').tofile(O+'judged.places');np.r_[len(a),a].astype('i4').tofile(O+'large.tiles');print('places to learn from',len(out),'judged',len(judged))
