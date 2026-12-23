"""Finland: weekday trips whose calendar ends between 29 December and 6 January.
Call: python3 -I calendar_end.py FOLDER (holds fin.zip and, unpacked, agency, routes, stops, calendar).
Writes lost.tsv and lost.ids there; then: unzip -p fin.zip stop_times.txt | grep -F -f lost.ids > lost.txt"""
import csv,sys,subprocess,collections
D=sys.argv[1]+"/"
def rows(n):
    p=subprocess.Popen(["unzip","-p",D+"fin.zip",n],stdout=subprocess.PIPE,text=True); return csv.DictReader(p.stdout)
cal={x["service_id"]:x for x in csv.DictReader(open(D+"calendar.txt"))}
end={s for s,c in cal.items() if c["end_date"]<="20270106" and c["end_date"]>="20261229" and c["start_date"]<="20261229" and (c["tuesday"]=="1" and c["thursday"]=="1")}
later=set()
for x in rows("calendar_dates.txt"):
    if x["service_id"] in end and x["exception_type"]=="1" and x["date"]>="20270107": later.add(x["service_id"])
end-=later
ag={x["agency_id"]:x["agency_name"] for x in csv.DictReader(open(D+"agency.txt"))}; ro={x["route_id"]:x for x in csv.DictReader(open(D+"routes.txt"))}
c=collections.Counter()
with open(D+"lost.tsv","w") as f, open(D+"lost.ids","w") as g:
    for t in rows("trips.txt"):
        if t["service_id"] in end:
            r=ro[t["route_id"]]; a=ag[r["agency_id"]]; c[a]+=1; f.write("\t".join((t["trip_id"],a,r["route_short_name"],r["route_long_name"]))+"\n"); g.write(t["trip_id"]+"\n")
print(sum(c.values()),c.most_common())
