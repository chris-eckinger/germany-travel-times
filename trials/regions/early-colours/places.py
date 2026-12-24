import numpy as np,json
D='work/europe/';R='work/run/';O='work/run3/'
f=lambda n,t:np.fromfile(D+n,t);la,ln=f('tile_latitudeE7.Int32Array','i4')/1e7,f('tile_longitudeE7.Int32Array','i4')/1e7;pop=f('tile_population.Uint32Array','u4').astype(float);to=f('tile_accessOffsets.Uint32Array','u4').astype('i8');ts=f('tile_accessStations.Int32Array','i4')
stop=np.diff(to)>0;first=np.full(len(la),-1);first[stop]=ts[to[:-1][stop]];P=json.load(open(D+'meta.json'))['parts'];land=np.where(stop,np.searchsorted([p['offset'] for p in P],first,'right')-1,-1);names=[p['key'] for p in P]
for k in 'germany france norway sweden slovenia'.split():
    x=np.flatnonzero(land==names.index(k));old=np.fromfile(R+k+'.places','i4')[1:];r=np.random.default_rng(11)
    x=x[np.min([np.hypot((la[x]-la[p])*111,(ln[x]-ln[p])*111*np.cos(np.radians(la[p]))) for p in old],0)>2]      # not next to a judged place
    q=np.unique(np.c_[la[x]*111//12,ln[x]*111*np.cos(np.radians(la[x].mean()))//12].astype(int),axis=0,return_inverse=True)[1].ravel();best=np.argsort(-np.bincount(q,pop[x]))[:60];city=[x[q==z][pop[x][q==z].argmax()] for z in best];new=np.r_[city,r.choice(x,120-len(city),replace=False)]
    p=np.r_[old,new].astype('i4');np.r_[len(p),p].astype('i4').tofile(O+k+'.places');t=np.fromfile(R+k+'.tiles','i4')[1:];s=np.fromfile(R+k+'.stops','i4')[1:];np.r_[len(t)+len(s),t,s].astype('i4').tofile(O+k+'.tiles');open(O+k+'.count','w').write(str(len(t)));print(k,len(old),len(new),len(t),len(s))
