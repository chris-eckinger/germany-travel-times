"""Which changes were planned? Gaps between the arrival of one line and the departure of another at the same stop, Monday to Thursday (Germany).
gaps.py <prepared timetable, DuckDB> <working folder>. Then split.py and weekend.py with the same two arguments."""
import sys
import duckdb,time
t0=time.time()
c=duckdb.connect(); c.sql("set threads=4; set memory_limit='10GB'")
c.sql(f"attach '{sys.argv[1]}' as g (read_only)")
c.sql("""create table h as select h.trip_id t, h.stop_sequence q, h.departure_station_id s, h.arrival_station_id e, h.departure_seconds d, h.arrival_seconds a, h.flags f, tr.route_id r,
 case when h.route_type=2 and regexp_matches(coalesce(ro.route_short_name,''),'^S ?[0-9]') or h.route_type=1 then 'S/U' when h.route_type=2 then 'train' when h.route_type in (0,3) then 'bus' else 'other' end m, coalesce(ro.route_short_name,'') n
 from g.service_day_hops h join g.trips tr on tr.trip_id=h.trip_id join g.routes ro on ro.route_id=tr.route_id where h.kind='weekday'""")
print('hops',c.sql("select count(*) from h").fetchall()[0],time.time()-t0)
# departures after which nothing goes to the same next stop for 30 minutes
c.sql("""create table dep as select * from (select *, lead(d) over (partition by s,e order by d) nx, lag(d) over (partition by s,e order by d) pv from h where f&1>0) where (nx is null or nx-d>=1800) and (pv is null or d-pv>=1800) and d between 21600 and 72000""")
c.sql("create table arr as select t,q,s as p,e as s,a,r,m,n from h where f&2>0 and a between 18000 and 72600")
print('dep',c.sql("select count(*) from dep").fetchall()[0],time.time()-t0)
c.sql("""create table pairs as select a.m am,d.m dm,(d.d-a.a)/60 g, a.s s, a.r ar, d.r dr, a.p p, d.e e, a.t atr, d.t dtr, d.d dd, d.nx nx, a.n an, d.n dn from arr a join dep d on d.s=a.s and d.d-a.a between -720 and 1200 where a.t<>d.t and a.r<>d.r and a.n<>d.n and a.p<>d.e""")
print('pairs',c.sql("select count(*) from pairs").fetchall()[0],time.time()-t0)
c.sql(f"copy pairs to '{sys.argv[2]}/pairs.parquet'")
for k in c.sql("select am,dm,count(*) from pairs group by 1,2 having count(*)>20000 order by 3 desc").fetchall():
  r=dict(c.sql(f"select floor(g)::int,count(*) from pairs where am='{k[0]}' and dm='{k[1]}' group by 1").fetchall()); print(k, ' '.join(f"{i}:{r.get(i,0)}" for i in range(-10,20)))
print(time.time()-t0)
