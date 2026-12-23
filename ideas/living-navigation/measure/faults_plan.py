"""Writes the invented faults (case0.u8 is none) and picks twelve places far apart."""
import numpy as np,json,os
from rails import container,station_places
g=container('../in/weekday.bin'); first,hops,m,dt,start=g('trip_first_station','<i4'),g('trip_hops','<u2'),g('trip_mode','u1'),g('trip_deutschlandticket','u1'),g('trip_start_time','<i4')
A,O=station_places('../in'); NS=len(container('../in/stations.bin')('change_row','u1')); A=np.r_[A,np.full(max(0,NS-len(A)),np.nan)]; O=np.r_[O,np.full(max(0,NS-len(O)),np.nan)]
rng=np.random.default_rng(21); c=np.fromfile('../de2/cols.i32','<i4'); p=np.fromfile('../de2/colpop.i32','<i4').clip(0).astype(float); la=np.fromfile('../de2/collat.i32','<i4')/1e7; lo=np.fromfile('../de2/collon.i32','<i4')/1e7
D=lambda a,b,x,y:np.hypot((x-a)*111.2,(y-b)*111.2*np.cos(np.radians(a)))
C=rng.choice(len(c),6,p=p/p.sum(),replace=False); cases=[]
def add(name,trip=None,station=None,walk=None,centre=None):
    z=np.zeros(len(m),'u1') if trip is None else trip; n=len(cases); np.concatenate([z.astype('u1'),(np.zeros(NS,'u1') if station is None else station.astype('u1')),(np.zeros(NS,'u1') if walk is None else walk.astype('u1'))]).tofile(f'case{n}.u8'); cases.append(dict(name=name,centre=centre,trips=int((z>0).sum())))
add('nothing')
for k in C:
    ce=[float(la[k]),float(lo[k])]; near=D(*ce,A,O)<25; b=(m==0)&near[first]
    add('buses missing, 25 km',b,centre=ce); add('buses missing before 9',b&(start<9*3600),centre=ce); add('half the buses missing',b&(rng.random(len(b))<.5),centre=ce); add('buses one hour late',2*b,centre=ce); add('walks between stops missing',walk=near,centre=ce)
G=np.fromfile('../back/group.i32','<i4'); gp=np.load('../back/gpos.npy'); use=np.zeros(NS); arr=g('hop_arrival_station','<i4'); np.add.at(use,arr[np.repeat(m>0,hops)],1); u=np.bincount(G[G>=0],use[G>=0]); 
for k in rng.choice(len(u),8,p=np.sqrt(u)/np.sqrt(u).sum(),replace=False): add('trains skip one station',station=G==k,centre=gp[k].tolist()); cases[-1]['calls']=int(u[k])
ld=(m==2)&(dt==0); add('1 in 10 long-distance trains missing',ld&(rng.random(len(m))<.1))
json.dump(cases,open('cases.json','w')); sla=np.fromfile('../de2/srclat.i32','<i4')/1e7; slo=np.fromfile('../de2/srclon.i32','<i4')/1e7; src=np.fromfile('../de2/src.i32','<i4'); print(len(src),'sources; modes',np.bincount(m),'long-distance',ld.sum(),len(cases),'cases')
E0=np.arange(len(src)-json.load(open('../de2/meta.json'))['anchors'],len(src)); ch=[E0[D(50.1,8.66,sla[E0],slo[E0]).argmin()]]
while len(ch)<12: d=np.min([D(sla[j],slo[j],sla[E0],slo[E0]) for j in ch],0); ch.append(E0[d.argmax()])
src[ch].astype('<i4').tofile('places.i32'); np.save('places.npy',np.c_[sla[ch],slo[ch]]); print(np.round(np.c_[sla[ch],slo[ch]],2).tolist()); c.tofile('cols.i32')
