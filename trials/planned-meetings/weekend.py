"""The meeting stops found Monday to Thursday, looked at on Saturday and Sunday. After split.py, same arguments."""
import sys
import duckdb
L=sys.argv[2]+'/'
c=duckdb.connect(); c.sql("set threads=4; set memory_limit='10GB'"); c.sql(f"attach '{sys.argv[1]}' as g (read_only)")
c.sql(f"""create table s as select s, count(*) filter (where g between 0 and 2.99) z, count(*) filter (where g between -10 and -6.01 or (g between 11 and 18.99 and floor(g)<>15))/11.0*3 b from '{L}x.parquet' where k<>'parallel' group by 1""")
c.sql("create table m as select s from s where z>=20 and z>3*b")
c.sql(f"copy (select s.*, x.la, x.lo from s join (select st.station_id s, avg(stop_lat::double) la, avg(stop_lon::double) lo from g.stop_station st join g.stops using(stop_id) group by 1) x using(s)) to '{L}s.parquet'")
for kind in ('saturday','sunday'):
  c.sql(f"""create or replace table h as select h.trip_id t,stop_sequence q,departure_station_id s,arrival_station_id e,departure_seconds d,arrival_seconds a,flags f,coalesce(route_short_name,'') n from g.service_day_hops h join g.trips using(trip_id) join g.routes using(route_id) where kind='{kind}' and h.route_type in (0,3)""")
  c.sql("""create or replace table dep as select * from (select *, lead(d) over (partition by s,e order by d) nx, lag(d) over (partition by s,e order by d) pv from h where f&1>0) where (nx is null or nx-d>=1800) and (pv is null or d-pv>=1800) and d between 21600 and 72000 and s in (from m)""")
  c.sql("""create or replace table p as select row_number() over () id,(d.d-a.a)/60 g,a.t atr,d.t dtr,a.s p,d.e e,d.d dd,a.e s from h a join dep d on d.s=a.e and d.d-a.a between -600 and 1140 where a.f&2>0 and a.t<>d.t and a.n<>d.n and a.s<>d.e""")
  c.sql("create or replace table par as select distinct id from p join h on h.t=p.atr and h.e=p.e and h.a>p.dd-900 union select distinct id from p join h on h.t=p.dtr and h.s=p.p and h.d<=p.dd")
  r=dict(c.sql("select floor(g)::int,count(*) from p left join par using(id) where par.id is null group by 1").fetchall()); print(kind,[(i,r.get(i,0)) for i in range(-10,19)])
