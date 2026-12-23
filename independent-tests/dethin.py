# German lines that keep some trips but lose more than half, as lists for inmap.mjs. FILE.zip FOLDER OUTPUT_FOLDER
import sys,json,duckdb,os,zipfile,shutil
zf,d,S=sys.argv[1:4]; c=duckdb.connect(); c.execute(f"set threads=4;set memory_limit='7GB';set temp_directory='{d}/tmp'"); z=zipfile.ZipFile(zf)
for t in("agency","routes","trips","calendar","calendar_dates","stops","stop_times"):
    if not os.path.exists(f"{d}/{t}.txt"):
        with z.open(t+".txt") as a, open(f"{d}/{t}.txt","wb") as o: shutil.copyfileobj(a,o,1<<22)
    c.execute(f"create view {t} as select * from read_csv('{d}/{t}.txt',all_varchar=true,header=true)")
W="monday tuesday wednesday thursday friday saturday sunday".split()
P=dict(zip(("20261222","20270113","20261219","20270116","20261220","20270117"),(1,2,5,5,6,6)))
for x,w in P.items(): c.execute(f"create table o{x} as select service_id from calendar where {W[w]}='1' and '{x}' between start_date and end_date and service_id not in (select service_id from calendar_dates where date='{x}' and exception_type='2') union select service_id from calendar_dates where date='{x}' and exception_type='1'")
for kind,x,y in(("weekday","20261222","20270113"),("saturday","20270116","20261219"),("sunday","20270117","20261220"),("saturdayrev","20261219","20270116")):
    c.execute(f"""create or replace table t0 as with n as (select agency_name ag,route_short_name line,sum((service_id in (select service_id from o{x}))::int) a,sum((service_id in (select service_id from o{y}))::int) b from trips join routes using(route_id) join agency using(agency_id) group by 1,2 having a>=8 and b>0 and b*2<a) select trip_id,ag,ag||' '||line||' '||a||'>'||b as line from trips join routes using(route_id) join agency on agency.agency_id=routes.agency_id join n on n.ag=agency_name and n.line=route_short_name where service_id in (select service_id from o{x})""")
    r=c.execute("""with s as (select st.trip_id,stop_sequence::int q,coalesce(departure_time,arrival_time) dep,stop_id from stop_times st where trip_id in (select trip_id from t0)), e as (select trip_id,arg_min(stop_id,q) f,arg_max(stop_id,q) l,arg_min(dep,q) t,list(stop_id order by q)[(count(*)//2)::int+1] m,list(dep order by q)[(count(*)//2)::int+1] tm from s group by 1)
    select ag,line,t,x.stop_name,x.stop_lat::float,x.stop_lon::float,tm,y.stop_name,y.stop_lat::float,y.stop_lon::float,v.stop_name,v.stop_lat::float,v.stop_lon::float from t0 join e using(trip_id) join stops x on x.stop_id=f join stops y on y.stop_id=m join stops v on v.stop_id=l""").fetchall()
    json.dump([[b,"",t,[n1,p1,o1],tm,[n2,p2,o2],[n3,p3,o3]] for a,b,t,n1,p1,o1,tm,n2,p2,o2,n3,p3,o3 in r],open(f"{S}/o-thin-{kind}.json","w")); print(kind,x,len(r))
