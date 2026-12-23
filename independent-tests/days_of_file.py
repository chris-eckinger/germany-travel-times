# Trips per day of one timetable file (ZIP), and trips per line on 7, 8 and 14 January 2027. Use: python3 -I days_of_file.py FILE.zip
import sys,zipfile,csv,io,datetime as D,collections
z=zipfile.ZipFile(sys.argv[1]);R=lambda n:csv.DictReader(io.TextIOWrapper(z.open(n),'utf-8-sig')) if n in z.namelist() else []
cal=list(R('calendar.txt'));ex=list(R('calendar_dates.txt'));tr=list(R('trips.txt'));rt={r['route_id']:r['route_short_name'] for r in R('routes.txt')}
n=collections.defaultdict(collections.Counter)
for t in tr:n[t['service_id']][rt[t['route_id']]]+=1
W=['monday','tuesday','wednesday','thursday','friday','saturday','sunday']
def day(d):
  s=d.strftime('%Y%m%d');on={c['service_id'] for c in cal if c['start_date']<=s<=c['end_date'] and c[W[d.weekday()]]=='1'}
  for e in ex:
    if e['date']==s:(on.add if e['exception_type']=='1' else on.discard)(e['service_id'])
  o=collections.Counter()
  for x in on:o+=n[x]
  return o
d=D.date(2026,12,14)
while d<=D.date(2027,2,7): print(d.strftime('%a %d.%m'),sum(day(d).values()),end='; ');d+=D.timedelta(1)
a,b,c=(day(D.date(2027,1,x)) for x in(7,8,14));print('\nline: Thu 7 / Fri 8 / Thu 14');print('; '.join(f"{k} {a[k]}/{b[k]}/{c[k]}" for k in sorted(set(a)|set(b),key=lambda k:-b[k])[:30]))
