"""Trains on Sunday evening, 16:00 to 22:00: trips that leave in it and stops made in it, on 3, 10, 17 and 24 January. evening.py <GTFS file> ..."""
import csv,io,sys,zipfile,collections,datetime
csv.field_size_limit(10**8); DAYS=(3,10,17,24); W='monday tuesday wednesday thursday friday saturday sunday'.split()
for f in sys.argv[1:]:
    z=zipfile.ZipFile(f); names={i.rsplit('/',1)[-1]:i for i in z.namelist()}
    def R(n,want):
        if n not in names: return
        r=csv.reader(io.TextIOWrapper(z.open(names[n]),'utf-8-sig',newline='')); h=[x.strip() for x in next(r)]; at=[h.index(w) if w in h else None for w in want]
        for q in r:
            if q: yield [q[i].strip() if i is not None and i<len(q) else '' for i in at]
    run={d:set() for d in DAYS}
    for q in R('calendar.txt',['service_id','start_date','end_date',*W]):
        for d in DAYS:
            if q[1]<=f'202701{d:02d}'<=q[2] and q[9]=='1': run[d].add(q[0])
    for s,date,t in R('calendar_dates.txt',['service_id','date','exception_type']):
        if date[:6]=='202701' and int(date[6:]) in run: (run[int(date[6:])].add if t=='1' else run[int(date[6:])].discard)(s)
    ag=dict(R('agency.txt',['agency_id','agency_name'])); one=next(iter(ag.values())) if len(ag)==1 else None
    rt={r:(one or ag.get(a,'?'),int(t)) for r,a,t in R('routes.txt',['route_id','agency_id','route_type'])}; rail=lambda t:t==2 or 100<=t<200
    allday=set().union(*run.values()); trip={t:(s,rt[r]) for t,s,r in R('trips.txt',['trip_id','service_id','route_id']) if s in allday and r in rt and rail(rt[r][1])}
    first={}; calls=collections.Counter()
    for t,dep,arr in R('stop_times.txt',['trip_id','departure_time','arrival_time']):
        if t in trip:
            c=dep or arr
            if not c: continue
            h,m=c.split(':')[:2]; v=int(h)*60+int(m); first[t]=min(first.get(t,9999),v)
            if 960<=v<1320:
                for d in DAYS:
                    if trip[t][0] in run[d]: calls[d]+=1
    n={d:collections.Counter() for d in DAYS}
    for t,v in first.items():
        if 960<=v<1320:
            for d in DAYS:
                if trip[t][0] in run[d]: n[d][trip[t][1]]+=1
    pc=lambda a,b:f'{100*(a/b-1):+.1f}%' if b else '-'
    tot={d:sum(n[d].values()) for d in DAYS}; print(f.ljust(24),'trains',[tot[d] for d in DAYS],'stops',[calls[d] for d in DAYS],'| 3 vs 10: trains',pc(tot[3],tot[10]),'stops',pc(calls[3],calls[10]),'| vs 17: trains',pc(tot[3],tot[17]),'stops',pc(calls[3],calls[17]))
    odd=sorted(((n[3][k]-n[10][k],k,n[3][k],n[10][k],n[17][k]) for k in set(n[3])|set(n[10]) if abs(n[3][k]-n[10][k])>=5 and abs(n[3][k]-n[10][k])>.03*max(1,n[10][k])),key=lambda x:-abs(x[0]))[:6]
    if odd: print('      ','; '.join(f"{k[0]} ({k[1]}) {a}/{b}/{c}" for _,k,a,b,c in odd))
