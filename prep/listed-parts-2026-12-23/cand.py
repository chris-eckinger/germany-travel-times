import duckdb
F=__import__('os').environ['FEED']+'/'
c=duckdb.connect(config={'memory_limit':'5GB','threads':2,'temp_directory':'tmp'})
r=lambda n:f"read_csv('{F}{n}.txt',header=true,all_varchar=true)"
c.execute(f"create table s as select stop_id,stop_name,stop_lat::double lat,stop_lon::double lon,coalesce(nullif(parent_station,''),stop_id) st from {r('stops')}")
c.execute("create table p as select a.stop_id,a.stop_name nm,case when 111.195*sqrt(pow(a.lat-b.lat,2)+pow((a.lon-b.lon)*cos(radians(a.lat)),2))>=5 then a.stop_id else b.stop_id end st from s a join s b on b.stop_id=a.st")
c.execute("create table q as select p.stop_id,p.nm,p.st,s.lat,s.lon from p join s on s.stop_id=p.st")
sec=lambda x:f"(split_part({x},':',1)::int*3600+split_part({x},':',2)::int*60+split_part({x},':',3)::int)"
c.execute(f"""create table bad as select trip_id from (select trip_id,departure_time,lat,lon,lead(arrival_time) over w a2,lead(lat) over w la2,lead(lon) over w lo2 from {r('stop_times')} join q using(stop_id) window w as (partition by trip_id order by stop_sequence::int))
 where substr(departure_time,1,5)=substr(a2,1,5) group by trip_id having sum(111.195*sqrt(pow(lat-la2,2)+pow((lon-lo2)*cos(radians(lat)),2)))>55""")
c.execute(f"copy (select trip_id,stop_sequence::int sq,q.st,q.nm,q.lat,q.lon,{sec('arrival_time')} a,{sec('departure_time')} d,coalesce(pickup_type,'0') pu,coalesce(drop_off_type,'0') dr from {r('stop_times')} join q using(stop_id) join bad using(trip_id) order by trip_id,sq) to 'bad.parquet'")
c.execute(f"copy (select t.trip_id,t.service_id,r.route_id,r.route_short_name line,r.route_type,a.agency_name from {r('trips')} t join bad using(trip_id) join {r('routes')} r using(route_id) join {r('agency')} a using(agency_id)) to 'badtrips.parquet'")
print(c.execute("select count(*) from bad").fetchall(), c.execute("select count(*) from 'bad.parquet'").fetchall())
print(c.execute("select route_type,agency_name,count(*),count(distinct line) from 'badtrips.parquet' group by all order by 3 desc limit 40").fetchall())
