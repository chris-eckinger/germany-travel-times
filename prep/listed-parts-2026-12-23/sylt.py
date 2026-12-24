import csv,pickle,collections
F=__import__('os').environ['FEED']+'/'
R=lambda f:csv.DictReader(open(F+f,encoding='utf-8-sig'))
ag={r['agency_id']:r['agency_name'] for r in R('agency.txt') if 'sylt' in r['agency_name'].lower()}
ro={r['route_id']:r for r in R('routes.txt') if r['agency_id'] in ag}
tr={r['trip_id']:r for r in R('trips.txt') if r['route_id'] in ro}
sv={r['service_id'] for r in tr.values()}
ex=collections.defaultdict(dict); [ex[r['date']].__setitem__(r['service_id'],r['exception_type']) for r in R('calendar_dates.txt') if r['service_id'] in sv]
cal=[r for r in R('calendar.txt') if r['service_id'] in sv]
W=['monday','tuesday','wednesday','thursday','friday','saturday','sunday']
import datetime
act={}
for d in ['20261219','20261220','20261222','20261226','20261227','20270102','20270103','20270116','20270117']:
    wd=W[datetime.date(int(d[:4]),int(d[4:6]),int(d[6:])).weekday()]
    s={r['service_id'] for r in cal if r['start_date']<=d<=r['end_date'] and r[wd]=='1'}
    s|={k for k,v in ex[d].items() if v=='1'}; s-={k for k,v in ex[d].items() if v=='2'}
    act[d]=[t for t,r in tr.items() if r['service_id'] in s]
    print(d,wd,len(act[d]),collections.Counter((ag[ro[tr[t]['route_id']]['agency_id']],ro[tr[t]['route_id']]['route_short_name'],ro[tr[t]['route_id']]['route_type']) for t in act[d]).most_common(9))
pickle.dump((ag,ro,tr,act),open('sylt.pickle','wb'))
