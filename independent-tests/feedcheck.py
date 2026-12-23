"""Two traps in timetable files (GTFS): trips whose calendar ends around New Year and have no January counterpart,
and trains whose calendars all started before the timetable change of 13 December 2026.
Call: python3 feedcheck.py NAME FILE.zip WORKFOLDER DECEMBER_DAY JANUARY_DAY   (days as YYYYMMDD; needs duckdb)
Counterpart: same first and last stop name, or same line and first stop name, leaving within 15 minutes."""
import sys,os,zipfile,shutil,duckdb
name,zf,work,D1,D2=sys.argv[1:6]; d=work+"/"+name; os.makedirs(d,exist_ok=True); z=zipfile.ZipFile(zf); have=set()
for n in z.namelist():
    b=os.path.basename(n)
    if b in("agency.txt","routes.txt","trips.txt","calendar.txt","calendar_dates.txt","stops.txt","stop_times.txt"):
        have.add(b)
        with z.open(n) as a, open(d+"/"+b,"wb") as o: shutil.copyfileobj(a,o,1<<22)
c=duckdb.connect(); c.execute(f"set memory_limit='5GB'; set threads=3; set temp_directory='{d}/tmp'; set preserve_insertion_order=false")
def view(t,cols):
    if t+".txt" not in have: c.execute(f"create table {t} as select "+",".join(f"''::varchar {x}" for x in cols)+" where false"); return
    c.execute(f"create view r_{t} as select * from read_csv('{d}/{t}.txt',all_varchar=true,header=true,delim=',',quote='\"',escape='\"',strict_mode=false,null_padding=true)")
    got={x[0].strip().lstrip(chr(65279)):x[0] for x in c.execute(f"describe r_{t}").fetchall()}
    c.execute(f"create table {t} as select "+",".join((f'trim("{got[x]}") {x}' if x in got else f"''::varchar {x}") for x in cols)+f" from r_{t}")
view("agency",["agency_id","agency_name"]); view("routes",["route_id","agency_id","route_short_name","route_long_name","route_type"]); view("trips",["trip_id","route_id","service_id"]); view("stops",["stop_id","stop_name"])
W=["monday","tuesday","wednesday","thursday","friday","saturday","sunday"]
view("calendar",["service_id","start_date","end_date"]+W); view("calendar_dates",["service_id","date","exception_type"]); view("stop_times",["trip_id","stop_sequence","departure_time","stop_id"])
c.execute("""create table act as with x as (select service_id,unnest(generate_series(strptime(start_date,'%Y%m%d'),strptime(end_date,'%Y%m%d'),interval 1 day)) dt,* exclude(service_id) from calendar where length(start_date)=8),
 y as (select service_id,strftime(dt,'%Y%m%d') date from x where [monday,tuesday,wednesday,thursday,friday,saturday,sunday][isodow(dt)]='1')
 select service_id,date from y where (service_id,date) not in (select service_id,date from calendar_dates where exception_type='2') union select service_id,date from calendar_dates where exception_type='1'""")
c.execute("create table span as select service_id,min(date) a,max(date) b from act group by 1")
c.execute("""create table ends as with s as (select trip_id,arg_min(stop_id,try_cast(stop_sequence as int)) f,arg_max(stop_id,try_cast(stop_sequence as int)) l,arg_min(departure_time,try_cast(stop_sequence as int)) t from stop_times group by 1)
 select t.trip_id,r.route_id,coalesce(nullif(r.route_short_name,''),r.route_long_name) line,coalesce(a.agency_name,r.agency_id) ag,try_cast(r.route_type as int) ty,t.service_id,p.a,p.b,x.stop_name f,y.stop_name l,try_cast(split_part(s.t,':',1) as int)*60+try_cast(split_part(s.t,':',2) as int) m
 from trips t join s using(trip_id) join routes r using(route_id) left join (select distinct on(agency_id) * from agency) a on a.agency_id=r.agency_id join span p on p.service_id=t.service_id left join stops x on x.stop_id=s.f left join stops y on y.stop_id=s.l""")
q=lambda s:c.execute(s).fetchall()
print("=====",name,"calendars",q("select min(a),max(b) from span")[0],"trips",D1,q(f"select count(*) from ends join act using(service_id) where date='{D1}'")[0][0],D2,q(f"select count(*) from ends join act using(service_id) where date='{D2}'")[0][0])
c.execute(f"create table jan as select e.* from ends e join act using(service_id) where date='{D2}'")
c.execute(f"create table dec as select e.* from ends e join act using(service_id) where date='{D1}' and e.b between '20261220' and '20270106'")
c.execute("""create table lost as select * from dec d where not exists(select 1 from jan j where j.f=d.f and j.l=d.l and abs(j.m-d.m)<=15) and not exists(select 1 from jan j where j.f=d.f and j.line=d.line and abs(j.m-d.m)<=15)""")
print("END trap: ending",q("select count(*) from dec")[0][0],"without January counterpart",q("select count(*) from lost")[0][0]); 
for r in q("select l.ag,count(*) n,(select count(*) from ends e join act using(service_id) where date='"+D1+"' and e.ag=l.ag) of_all,(select count(*) from jan j where j.ag=l.ag) jan,string_agg(distinct line,' ') from lost l group by l.ag order by n desc limit 9"): print("   ",r[0],"|",r[1],"of",r[2],"in Dec,",r[3],"in Jan | lines",(r[4] or "")[:70])
print("OPERATORS with a third fewer trips in January:"); 
for r in q(f"with x as (select ag,count(*) n from ends join act using(service_id) where date='{D1}' group by 1), y as (select ag,count(*) n from jan group by 1), z as (select e.ag,max(b) b from ends e group by 1) select x.ag,x.n,coalesce(y.n,0),z.b from x left join y using(ag) left join z using(ag) where x.n>=5 and coalesce(y.n,0)<0.67*x.n order by x.n-coalesce(y.n,0) desc limit 14"): print("   ",r)
print("THINNED LINES (keep some trips, lose more than half; a rule that only fills empty lines misses them):",q(f"with n as (select ag,line,sum((d='{D1}')::int) a,sum((d='{D2}')::int) b from (select ag,line,date d from ends join act using(service_id) where date in('{D1}','{D2}')) group by 1,2) select count(*),sum(a),sum(b) from n where a>=8 and b>0 and b*2<a")[0])
for r in q(f"with n as (select ag,line,sum((d='{D1}')::int) a,sum((d='{D2}')::int) b from (select ag,line,date d from ends join act using(service_id) where date in('{D1}','{D2}')) group by 1,2) select ag,line,a::int,b::int from n where a>=8 and b>0 and b*2<a order by a-b desc limit 12"): print("   ",r)
R="(ty=2 or ty between 100 and 117)"
print("RAIL START: trains on",D2,q(f"select count(*) from jan where {R}")[0][0],"of them running before 13 Dec",q(f"select count(*) from jan where {R} and a<'20261212'")[0][0],"| first dates",q(f"select a,count(*) n from jan where {R} group by 1 order by n desc limit 4"))
for r in q(f"select ag,count(*) n,sum((a<'20261212')::int) o,min(a) from jan where {R} group by 1 having o>0 order by o desc limit 8"): print("   ",r)
shutil.rmtree(d)
