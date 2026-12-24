"""Finds trips that one line's timetable has cut in two, and writes the pairs as numbers of the packed table.
python3 find_cuts.py <timetable.duckdb> <weekday.bin> <pairs.json>"""
import duckdb,sys,struct,json,numpy as np
db,packed,out=sys.argv[1:4]
b=open(packed,'rb').read(); T={1:np.uint8,2:np.uint16,4:np.int32}; P={}
for i in range(struct.unpack_from('<I',b,12)[0]):
    at=64+40*i; ty,n,fr=struct.unpack_from('<III',b,at+24); P[b[at:at+24].split(b'\0')[0].decode()]=np.frombuffer(b,T[ty&255],n,fr)
hops=P['trip_hops'].astype(np.int64); first=np.r_[0,np.cumsum(hops)]
c=duckdb.connect(db,read_only=True); c.execute("set threads=4")
# One key per trip: start, number of stops, and all rides and waits of the way.
ride=P['hop_ride'].astype(np.int64); dwell=P['hop_dwell'].astype(np.int64); place=np.arange(len(ride))-np.repeat(first[:-1],hops)
w=np.random.default_rng(1).integers(1,2**31,600)
key=lambda ride,dwell,place,start: np.add.reduceat((ride*w[place%600]+dwell*w[(place*7+3)%600]),start)
c.execute("create temp table h as select trip_id,stop_sequence q,departure_seconds d,arrival_seconds a from service_day_hops where kind='weekday' order by trip_id,q")
H=c.execute("select trip_id,d,a from h order by trip_id,q").fetchnumpy(); ids=H['trip_id']
new=np.r_[True,ids[1:]!=ids[:-1]]; s=np.flatnonzero(new); n=np.diff(np.r_[s,len(ids)]); d=H['d'].astype(np.int64); a=H['a'].astype(np.int64); pl=np.arange(len(d))-np.repeat(s,n)
wait_after=np.r_[d[1:]-a[:-1],0]; wait_after[np.r_[s[1:]-1,len(d)-1]]=0; wait_before=np.r_[0,d[1:]-a[:-1]]; wait_before[s]=0
if P['hop_dwell'][first[1:]-1].max()==0 and dwell[first[:-1]].max()>0: wait=wait_after
else: wait=wait_before
kd=key(a-d,wait,pl,s); kp=key(ride,dwell,place,first[:-1])
look={}
for t,(x,st,m) in enumerate(zip(kp.tolist(),P['trip_start_time'].tolist(),hops.tolist())): look.setdefault((x,st,m),[]).append(t)
mine={}; hit=0
for i,(x,st,m) in enumerate(zip(kd.tolist(),d[s].tolist(),n.tolist())):
    f=look.get((x,st,m)); 
    if f: mine[ids[s[i]]]=f; hit+=1
print('trips found again',hit,'of',len(s))
c.execute("""create temp table e as with h as (select * from service_day_hops where kind='weekday')
 select trip_id, count(*) hops, arg_min(departure_station_id,stop_sequence) s0, arg_min(arrival_station_id,stop_sequence) s1, min(departure_seconds) t0,
 arg_max(arrival_station_id,stop_sequence) e0, arg_max(departure_station_id,stop_sequence) e1, max(arrival_seconds) t1, list(distinct departure_station_id) seen from h group by trip_id""")
c.execute("""create temp table x as select e.*, r.route_id, r.agency_id, r.route_short_name n, r.route_type::int ty, a.agency_name from e join trips using(trip_id) join routes r using(route_id) join agency a using(agency_id)""")
c.execute("""create temp table p as select a.trip_id f, b.trip_id g, a.n, a.ty, a.agency_name, b.t0-a.t1 gap, a.e0 place, a.e1 before, b.s1 after, a.s0 origin, b.e0 goal, a.route_id=b.route_id same_route, a.t1 t,
  list_contains(a.seen,b.s1) back, b.e0=a.s0 or list_contains(a.seen,b.e0) returns, a.hops ha,b.hops hb
  from x a join x b on a.e0=b.s0 and a.agency_id=b.agency_id and a.n=b.n and a.ty=b.ty and b.t0-a.t1 between 0 and 300 and a.trip_id<>b.trip_id""")
c.execute("create temp table q as select *, count(*) over(partition by f) cf, count(*) over(partition by g) cg from p")
rows=c.execute("select f,g,n,ty,agency_name,gap,back,returns,cf,cg from q where not back order by gap").fetchall()
end=P['hop_arrival_station'][first[1:]-1]; begin=P['trip_first_station']; last_t=np.add.reduceat(ride+dwell,first[:-1])+P['trip_start_time']
pairs=[];lost=0; usedf=set(); usedg=set()
for f,g,name,ty,ag,gap,back,ret,cf,cg in rows:
    if ret or f in usedf or g in usedg: continue
    ok=[(x,y) for x in mine.get(f,[]) for y in mine.get(g,[]) if end[x]==begin[y]]
    if len(ok)<1: lost+=1; continue
    usedf.add(f); usedg.add(g); pairs.append([int(ok[0][0]),int(ok[0][1]),int(gap),int(ty),name,ag])
print('pairs',len(pairs),'not found again',lost, 'by type',{t:sum(p[3]==t for p in pairs) for t in range(8)})
json.dump(pairs,open(out,'w'))
