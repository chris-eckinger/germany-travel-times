# Trips of the named operators on one day, as a list for inmap.mjs. FILE.zip OUT.json DAY OPERATOR...
import sys,os,zipfile,csv,io,json,datetime,collections
zf,out,day,*ops=sys.argv[1:]; z=zipfile.ZipFile(zf); R=lambda n: csv.DictReader(io.TextIOWrapper(z.open(n),"utf-8-sig"))
ag={a["agency_id"]:a["agency_name"].strip() for a in R("agency.txt")}; ro={r["route_id"]:r for r in R("routes.txt") if any(o in ag.get(r["agency_id"],"") for o in ops)}
d=datetime.date(int(day[:4]),int(day[4:6]),int(day[6:])).strftime("%A").lower(); on=set()
if "calendar.txt" in z.namelist(): on={c["service_id"] for c in R("calendar.txt") if c["start_date"]<=day<=c["end_date"] and c[d]=="1"}
for c in R("calendar_dates.txt"):
    if c["date"]==day: (on.add if c["exception_type"]=="1" else on.discard)(c["service_id"])
tr={t["trip_id"]:t for t in R("trips.txt") if t["route_id"] in ro and t["service_id"] in on}; rows=collections.defaultdict(list)
for s in R("stop_times.txt"):
    if s["trip_id"] in tr: rows[s["trip_id"]].append((int(s["stop_sequence"]),s["departure_time"] or s["arrival_time"],s["arrival_time"],s["stop_id"]))
st={s["stop_id"]:(s["stop_name"],float(s["stop_lat"] or 0),float(s["stop_lon"] or 0)) for s in R("stops.txt")}; o=[]
for t,l in rows.items():
    l.sort(); r=ro[tr[t]["route_id"]]; m=l[len(l)//2]; o.append([ag[r["agency_id"]],r["route_short_name"] or r["route_long_name"],l[0][1],st[l[0][3]],m[1],st[m[3]],st[l[-1][3]]])
json.dump(o,open(out,"w")); print(out,len(o))
