"""Leaves out parallel lines, splits the bus meetings by kind and lists the stops where buses are made to meet. After gaps.py, same arguments."""
import sys
import duckdb,time
t0=time.time(); L=sys.argv[2]+'/'
c=duckdb.connect(); c.sql("set threads=4; set memory_limit='10GB'"); c.sql(f"attach '{sys.argv[1]}' as g (read_only)")
c.sql(f"create table p as select row_number() over () id,* from '{L}pairs.parquet' where am='bus' and dm='bus' and g between -10 and 19")
c.sql("create table h as select trip_id t,stop_sequence q,departure_station_id s,arrival_station_id e,departure_seconds d,arrival_seconds a from g.service_day_hops where kind='weekday' and route_type in (0,3)")
c.sql("create table ends as select t, arg_max(e,q) last, arg_min(s,q) first, max(a) la, min(d) fd from h group by 1")
# parallel: the arriving trip itself goes on to the next stop of the other, or the other came from the arriving one's last stop
c.sql("create table par as select distinct id from p join h on h.t=p.atr and h.e=p.e and h.a>p.dd-900 union select distinct id from p join h on h.t=p.dtr and h.s=p.p and h.d<=p.dd")
c.sql("""create table x as select p.*, case when par.id is not null then 'parallel' when x.last=p.s and y.first=p.s then 'one ends, other starts' when x.last=p.s then 'arriving ends' when y.first=p.s then 'departing starts' else 'both run through' end k from p left join par using(id) join ends x on x.t=p.atr join ends y on y.t=p.dtr""")
c.sql(f"copy x to '{L}x.parquet'")
for (k,) in c.sql("select distinct k from x order by 1").fetchall():
  r=dict(c.sql(f"select floor(g)::int,count(*) from x where k='{k}' group by 1").fetchall()); b=sum(r[i] for i in (-10,-9,-8,-7,-6,13,14,16,17,18))/10
  print(k,'base',int(b),'excess 0..6',[int(r[i]-b) for i in range(-3,9)])
print('stations by excess at 0-2 min against the usual, not parallel')
c.sql(f"""create table s as select s, count(*) filter (where g between 0 and 2.99) z, count(*) filter (where g between -10 and -6.01 or g between 11 and 18.99 and floor(g)<>15)/11.0*3 b from x where k<>'parallel' group by 1""")
print(c.sql("select count(*), sum(z), sum(b), count(*) filter(where z>=20 and z>3*b), sum(z) filter(where z>=20 and z>3*b), sum(b) filter(where z>=20 and z>3*b) from s").fetchall())
print(c.sql("select stop_name,z,b from s join (select st.station_id, any_value(p.stop_name) stop_name from g.stop_station st join g.stops p using(stop_id) group by 1) n on n.station_id=s.s where z>3*b order by z-b desc limit 25").fetchall())
print(time.time()-t0)
