"""choose.py DUMP OUT country ...: places and tiles for scout_large"""
import numpy as np,json,sys
D,O=sys.argv[1]+'/',sys.argv[2]+'/'
f=lambda n,t:np.fromfile(D+n,t)
hi,lo=f('tile_high.Uint32Array','u4'),f('tile_low.Uint32Array','u4');la,ln=f('tile_latitudeE7.Int32Array','i4')/1e7,f('tile_longitudeE7.Int32Array','i4')/1e7
pop=f('tile_population.Uint32Array','u4').astype(float);to=f('tile_accessOffsets.Uint32Array','u4').astype('i8');ts=f('tile_accessStations.Int32Array','i4');tw=f('tile_accessSeconds.Uint16Array','u2')
stop=np.diff(to)>0;first=np.full(len(la),-1);first[stop]=ts[to[:-1][stop]]
P=json.load(open(D+'meta.json'))['parts'];offs=[p['offset'] for p in P];land=np.where(stop,np.searchsorted(offs,first,'right')-1,-1)
key=((hi&0xFFFFF).astype('i8')<<8)|(lo>>24);isA=np.zeros(len(la),bool);isA[np.unique(key,return_index=True)[1]]=True;del hi,lo,key
sla,slo=np.fromfile(D+'lat.f8','f8')/1e7,np.fromfile(D+'lon.f8','f8')/1e7;W=D+'weekday/'
g=lambda n,t:np.fromfile(W+n,t)
h=g('trip_hops.Uint16Array','u2').astype('i8');m=g('trip_mode.Uint8Array','u1');fs=g('trip_first_station.Int32Array','i4');arr=g('hop_arrival_station.Int32Array','i4');b=np.r_[0,np.cumsum(h)[:-1]]
o=np.repeat(fs,h);dist=np.hypot((sla[arr]-sla[o])*111.2,(slo[arr]-slo[o])*111.2*np.cos(np.radians(sla[o])));longbus=(m!=2)&(np.maximum.reduceat(dist,b)>=60);del dist,o
train=np.zeros(len(sla),bool);train[fs[m==2]]=True;train[arr[np.repeat(m==2,h)]]=True;calls=np.bincount(arr[np.repeat(longbus,h)],minlength=len(sla))
sq=((sla*111.2//5).astype(int)*100000+((slo+30)*111.2*np.cos(np.radians(np.floor(sla)))//5).astype(int));c=np.flatnonzero(calls);c=c[np.lexsort((-calls[c],sq[c]))];busy=c[np.unique(sq[c],return_index=True)[1]]
anchor=np.union1d(np.flatnonzero(train),busy)
own=np.repeat(np.arange(len(la)),np.diff(to));s=np.lexsort((tw,ts));near=np.full(len(sla),-1);u,i=np.unique(ts[s],return_index=True);near[u]=own[s[i]];del own,s
at=np.unique(near[anchor]);at=at[at>=0];print('anchor stations',len(anchor),'their tiles',len(at));names=[p['key'] for p in P]
for k in sys.argv[3:]:
    c=names.index(k);r=np.random.default_rng(3);x=np.flatnonzero(land==c);q=np.unique(np.c_[la[x]*111//20,ln[x]*111*np.cos(np.radians(la[x].mean()))//20].astype(int),axis=0,return_inverse=True)[1].ravel()
    best=np.argsort(-np.bincount(q,pop[x]))[:36];city=[x[q==z][pop[x][q==z].argmax()] for z in best];rnd=r.choice(x,36,replace=False);pl=np.r_[city,rnd]
    box=(la>la[x].min()-1)&(la<la[x].max()+1)&(ln>ln[x].min()-1.5)&(ln<ln[x].max()+1.5)
    wide=np.flatnonzero(box&isA);wide=np.sort(r.choice(wide,min(20000,len(wide)),replace=False));cities=[]
    for p in pl:
        z=np.flatnonzero((abs(ln-ln[p])<.283)&(abs(la-la[p])<.577*np.cos(np.radians(la[p]))));cities.append(r.choice(z,min(800,len(z)),replace=False))
    ax=at[box[at]];tl=np.r_[wide,np.concatenate(cities),ax].astype('i4');np.r_[len(tl),tl].astype('i4').tofile(O+k+'.tiles');np.r_[len(pl),pl].astype('i4').tofile(O+k+'.places')
    np.savez(O+k+'.npz',wide=len(wide),city=[len(z) for z in cities],anchors=len(ax),la=la[tl],ln=ln[tl],pla=la[pl],pln=ln[pl],pop=pop[tl],walk=np.where(stop[tl],0,1))
    print(k,'places',len(pl),'wide',len(wide),'city',sum(map(len,cities)),'anchors',len(ax),flush=True)
