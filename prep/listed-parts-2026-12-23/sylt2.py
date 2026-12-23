import duckdb,pickle
F=__import__('os').environ['FEED']+'/'
ag,ro,tr,act=pickle.load(open('sylt.pickle','rb')); ok=[t for d in('20261222','20270102','20270103') for t in act[d] if 'Verkehrs' in ag[ro[tr[t]['route_id']]['agency_id']]]
c=duckdb.connect(config={'memory_limit':'4GB','threads':2}); r=lambda n:f"read_csv('{F}{n}.txt',header=true,all_varchar=true)"
c.execute("create table t(trip_id varchar)"); c.executemany("insert into t values(?)",[[x] for x in sorted(set(ok))])
c.execute(f"create table s as select stop_id,stop_name,stop_lat::double lat,stop_lon::double lon,coalesce(nullif(parent_station,''),stop_id) st from {r('stops')}")
c.execute("create table q as select a.stop_id,a.stop_name nm,case when 111.195*sqrt(pow(a.lat-b.lat,2)+pow((a.lon-b.lon)*cos(radians(a.lat)),2))>=5 then a.stop_id else b.stop_id end st from s a join s b on b.stop_id=a.st")
sec=lambda x:f"(split_part({x},':',1)::int*3600+split_part({x},':',2)::int*60+split_part({x},':',3)::int)"
R=c.execute(f"select trip_id,stop_sequence::int,q.st,s.stop_name,s.lat,s.lon,{sec('arrival_time')},{sec('departure_time')},coalesce(pickup_type,'0'),coalesce(drop_off_type,'0') from {r('stop_times')} join t using(trip_id) join q using(stop_id) join s on s.stop_id=q.st order by 1,2").fetchall()
pickle.dump(R,open('sylt-calls.pickle','wb')); print(len(R),R[:3])
