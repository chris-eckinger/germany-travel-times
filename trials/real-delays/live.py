# Live delays of buses and trams from snapshots of the open feed (CC BY-SA 4.0, https://gtfs.de/de/realtime/).
#   python3 live.py <folder to work in> <prepared Germany database> <service date YYYYMMDD> <snapshot.pb ...>
# Writes live.duckdb there. "arr"/"dep" are seconds late, "pa"/"pd" the planned seconds after midnight.
import sys,csv,os,duckdb
def fields(b,p=0,e=None):
    e=len(b) if e is None else e
    while p<e:
        k=0;s=0
        while True:
            c=b[p];p+=1;k|=(c&127)<<s;s+=7
            if c<128:break
        w=k&7;f=k>>3
        if w==0:
            v=0;s=0
            while True:
                c=b[p];p+=1;v|=(c&127)<<s;s+=7
                if c<128:break
            yield f,v
        elif w==2:
            v=0;s=0
            while True:
                c=b[p];p+=1;v|=(c&127)<<s;s+=7
                if c<128:break
            yield f,b[p:p+v];p+=v
        elif w==5: yield f,b[p:p+4];p+=4
        elif w==1: yield f,b[p:p+8];p+=8
        else: raise SystemExit('wire')
def sg(v): return v-(1<<64) if v>>63 else v

W,BASE,DATE=os.path.join(sys.argv[1],''),sys.argv[2],sys.argv[3]
c=duckdb.connect(W+'live.duckdb')
c.sql("create or replace table u(snap int,now int,trip varchar,seq int,stop varchar,arr int,dep int,rel int,trel int)")
for k,name in enumerate(sys.argv[4:]):
    b=open(name,'rb').read();now=None;out=open(W+'u.csv','w');w=csv.writer(out)
    for f,v in fields(b):
        if f==1: now=[y for x,y in fields(v) if x==3][0]
        if f!=2: continue
        for x,y in fields(v):
            if x!=3: continue
            t=None;date=None;trel=0;S=[]
            for a,z in fields(y):
                if a==1:
                    for q,r in fields(z):
                        if q==1:t=r.decode()
                        if q==3:date=r.decode()
                        if q==4:trel=r
                elif a==2:
                    s=[None,None,None,None,0]
                    for q,r in fields(z):
                        if q==1:s[0]=r
                        if q==4:s[1]=r.decode()
                        if q in(2,3):
                            for m,n in fields(r):
                                if m==1:s[q]=sg(n)
                        if q==5:s[4]=r
                    S.append(s)
            if date!=DATE:continue
            sec=(now+3600)%86400
            if not S: w.writerow([k,sec,t,None,None,None,None,None,trel])
            for s in S:w.writerow([k,sec,t,*s,trel])
    out.close();c.sql(f"insert into u from read_csv('{W}u.csv',header=false,columns={{'a':'int','b':'int','c':'varchar','d':'int','e':'varchar','f':'int','g':'int','h':'int','i':'int'}})")
c.sql(f"attach '{BASE}' as g (read_only)")
c.sql("""create or replace table x as select u.*, s.arrival_seconds pa,s.departure_seconds pd, r.route_type::int rt, r.route_short_name line, r.agency_id ag, coalesce(ss.station_id,u.stop) station
 from u join g.trips t on t.trip_id=u.trip join g.routes r using(route_id) left join g.stop_times s on s.trip_id=u.trip and s.stop_sequence=u.seq left join g.stop_station ss on ss.stop_id=u.stop""")
print(c.sql("select snap,now,count(distinct trip) trips,count(*) n, count(*) filter(pa is null and seq is not null) nomatch, count(*) filter(rel=1) skipped,count(distinct trip) filter(trel=3) canceled from x group by all order by 1"))
