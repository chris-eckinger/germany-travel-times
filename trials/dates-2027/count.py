"""Trips per date in GTFS files, by company and trains / other. count.py <country> : table of our days against ordinary ones two weeks later."""
import csv,io,sys,zipfile,collections,datetime,glob,json
csv.field_size_limit(10**8)
D=datetime.date; DAYS={'Thu':[(7,14),(7,21)],'Fri':[(8,15),(8,22)],'Sat':[(2,9),(2,16),(2,23)],'Sun':[(3,10),(3,17),(3,24)]}
need=sorted({x for v in DAYS.values() for p in v for x in p})
def rows(z,n):
    names={i.rsplit('/',1)[-1]:i for i in z.namelist()}
    if n not in names: return
    for r in csv.DictReader(io.TextIOWrapper(z.open(names[n]),'utf-8-sig',newline=''),skipinitialspace=True): yield {(k or '').strip():(v or '').strip() if isinstance(v,str) else v for k,v in r.items()}
tot=collections.defaultdict(lambda:collections.Counter())
for f in sorted(glob.glob(sys.argv[1]+'/*.zip')):
    try: z=zipfile.ZipFile(f)
    except Exception as e: print(f,'unreadable',e); continue
    ag={r.get('agency_id',''):r['agency_name'] for r in rows(z,'agency.txt')}; one=next(iter(ag.values())) if len(ag)==1 else None
    rt={r['route_id']:(one or ag.get(r.get('agency_id',''),'?'),(lambda t:t==2 or 100<=t<200)(int(r['route_type']))) for r in rows(z,'routes.txt')}
    s=collections.Counter(); 
    for r in rows(z,'trips.txt'): s[r['service_id'],rt.get(r['route_id'],('?',False))]+=1
    run={d:set() for d in need}; W='monday tuesday wednesday thursday friday saturday sunday'.split()
    hi='0'
    for r in rows(z,'calendar.txt'):
        hi=max(hi,r['end_date'])
        for d in need:
            x=D(2027,1,d); 
            if r['start_date']<=x.strftime('%Y%m%d')<=r['end_date'] and r[W[x.weekday()]]=='1': run[d].add(r['service_id'])
    for r in rows(z,'calendar_dates.txt'):
        hi=max(hi,r['date'])
        if r['date'][:6]=='202701' and int(r['date'][6:]) in run:
            (run[int(r['date'][6:])].add if r['exception_type']=='1' else run[int(r['date'][6:])].discard)(r['service_id'])
    print(f,'reaches',hi,file=sys.stderr)
    for (sv,k),n in s.items():
        for d in need:
            if sv in run[d]: tot[d][k]+=n
json.dump({d:[[*k,n] for k,n in tot[d].items()] for d in need},open(sys.argv[1]+'/count.json','w'))
def pc(a,b): return f'{100*(a-b)/b:+.1f}' if b else '-'
for day,ps in DAYS.items():
    out=[]
    for a,b in ps:
        A,B=tot[a],tot[b]; out.append(f"{a} vs {b}: all {pc(sum(A.values()),sum(B.values()))} ({sum(A.values())}/{sum(B.values())}) trains {pc(sum(n for k,n in A.items() if k[1]),sum(n for k,n in B.items() if k[1]))}")
    print(sys.argv[1],day,' | '.join(out))
    a,b=ps[-2] if len(ps)>2 else ps[0]
    odd=[(tot[a][k]-tot[b][k],k,tot[a][k],tot[b][k]) for k in set(tot[a])|set(tot[b]) if max(tot[a][k],tot[b][k])>=60 and abs(tot[a][k]-tot[b][k])>.03*max(tot[b][k],1)]
    print('    companies over 3%:',len(odd),'; '.join(f"{k[0]}{' (trains)' if k[1] else ''} {x}/{y}" for _,k,x,y in sorted(odd,key=lambda o:-abs(o[0]))[:9]))
