"""Lines that keep some trips on the sample day but fall below half of a normal December weekday, as CSV.
Call: python3 thinned_lines.py FILE.zip WORKFOLDER DECEMBER_DAY SAMPLE_DAY OUT.csv [first_trips_in_december=8]   (needs duckdb)
trips_per_line counts all route ids of the same agency and line name together, as the finding was made."""
import sys,os,zipfile,shutil,duckdb,datetime
zf,d,D1,D2,out=sys.argv[1:6]; least=int((sys.argv[6:] or [8])[0]); os.makedirs(d,exist_ok=True); z=zipfile.ZipFile(zf); c=duckdb.connect(); c.execute("set threads=4")
F={"agency":["agency_id","agency_name"],"routes":["route_id","agency_id","route_short_name","route_long_name","route_type"],"trips":["trip_id","route_id","service_id"],"calendar":["service_id","start_date","end_date","monday","tuesday","wednesday","thursday","friday","saturday","sunday"],"calendar_dates":["service_id","date","exception_type"]}
names={os.path.basename(n):n for n in z.namelist()}
for t,cols in F.items():
    if t+".txt" not in names: c.execute(f"create table {t} as select "+",".join(f"''::varchar {x}" for x in cols)+" where false"); continue
    with z.open(names[t+".txt"]) as a,open(f"{d}/{t}.txt","wb") as o: shutil.copyfileobj(a,o)
    r=f"read_csv('{d}/{t}.txt',all_varchar=true,header=true,delim=',',quote='\"',escape='\"',strict_mode=false,null_padding=true)"
    got={x[0].strip().lstrip(chr(65279)):x[0] for x in c.execute(f"describe select * from {r}").fetchall()}
    c.execute(f"create table {t} as select "+",".join(f'trim("{got[x]}") {x}' if x in got else f"''::varchar {x}" for x in cols)+f" from {r}"); os.remove(f"{d}/{t}.txt")
W="monday tuesday wednesday thursday friday saturday sunday".split()
for x in (D1,D2):
    w=W[datetime.datetime.strptime(x,"%Y%m%d").weekday()]
    c.execute(f"create or replace table o{x} as select service_id from calendar where {w}='1' and '{x}' between start_date and end_date and service_id not in (select service_id from calendar_dates where date='{x}' and exception_type='2') union select service_id from calendar_dates where date='{x}' and exception_type='1'")
c.execute(f"""create table n as select coalesce(a.agency_id,r.agency_id,'') agency_id,coalesce(a.agency_name,r.agency_id,'') agency_name,coalesce(nullif(r.route_short_name,''),r.route_long_name,'') line,r.route_id,any_value(r.route_type) route_type,
 count(*) filter(where service_id in (select service_id from o{D1}))::int trips_december,count(*) filter(where service_id in (select service_id from o{D2}))::int trips_sample_day
 from trips t join routes r using(route_id) left join (select distinct on(agency_id) * from agency) a on a.agency_id=r.agency_id or (r.agency_id='' and (select count(*) from agency)=1) group by 1,2,3,4""")
c.execute(f"""copy (with l as (select agency_name,line,sum(trips_december)::int a,sum(trips_sample_day)::int b from n group by 1,2 having a>={least} and b>0 and b*2<a)
 select n.agency_id,agency_name,line,route_id,route_type,trips_december,trips_sample_day,a line_december,b line_sample_day from n join l using(agency_name,line) where trips_december+trips_sample_day>0 order by a-b desc,agency_name,line,route_id) to '{out}' (header,delimiter ',')""")
q=lambda s:c.execute(s).fetchall()
tot=q("select sum(trips_december)::int,sum(trips_sample_day)::int from n")[0]
print(os.path.basename(out),"all trips",D1,tot[0],D2,tot[1],"| thinned lines:",q(f"with l as (select agency_name,line,sum(trips_december)::int a,sum(trips_sample_day)::int b from n group by 1,2 having a>={least} and b>0 and b*2<a) select count(*),sum(a),sum(b) from l")[0])
for r in q(f"select agency_name,line,sum(trips_december)::int a,sum(trips_sample_day)::int b from n group by 1,2 having a>={least} and b>0 and b*2<a order by a-b desc limit 12"): print("   ",*r)
