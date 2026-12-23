# Operators whose trips differ by more than half between two days. FILE.zip FOLDER DAY DAY [DAY DAY ...]
import sys,zipfile,os,shutil,duckdb
z=zipfile.ZipFile(sys.argv[1]); d=sys.argv[2]; c=duckdb.connect(); c.execute("set threads=4")
for t in("agency","routes","trips","calendar","calendar_dates"):
    if t+".txt" in z.namelist():
        with z.open(t+".txt") as a, open(f"{d}/{t}.txt","wb") as o: shutil.copyfileobj(a,o)
        c.execute(f"create table {t} as select * from read_csv('{d}/{t}.txt',all_varchar=true,header=true)")
days=sys.argv[3:]; W="monday tuesday wednesday thursday friday saturday sunday".split(); import datetime
sel=[]
for x in dict.fromkeys(days):
    w=W[datetime.datetime.strptime(x,"%Y%m%d").weekday()]
    c.execute(f"create table on_{x} as select service_id from calendar where {w}='1' and '{x}' between start_date and end_date and service_id not in (select service_id from calendar_dates where date='{x}' and exception_type='2') union select service_id from calendar_dates where date='{x}' and exception_type='1'")
    sel.append(f"sum((service_id in (select service_id from on_{x}))::int) d{x}")
c.execute(f"create table n as select agency_name ag,{','.join(sel)} from trips join routes using(route_id) join agency using(agency_id) group by 1")
print("operators",c.execute("select count(*) from n").fetchone()[0], c.execute("select "+",".join(f"sum(d{x})" for x in dict.fromkeys(days))+" from n").fetchone())
import json; bad={}
for a,b in zip(days[::2],days[1::2]):
    r=c.execute(f"select ag,d{a},d{b} from n where greatest(d{a},d{b})>=10 and least(d{a},d{b})*2<greatest(d{a},d{b}) order by greatest(d{a},d{b}) desc").fetchall(); bad[a+b]=r
    print("##",a,b,"operators that differ by more than half:",len(r)); [print("  ",x) for x in r[:28]]
json.dump(bad,open(d+"/bad.json","w"))
