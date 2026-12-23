"""The lines of a country's own files that count for the Deutschlandticket on at least one ride, with their number of trips.
No long-distance train may be among them.   python3 -I checks/countries_ticket_lines.py <country> ...   (from the repository folder)"""
import sys,numpy as np,collections,duckdb; sys.path.insert(0, 'prep')
from container import read_container as R
for c in sys.argv[1:]:
    s=R(f'data/{c}/built/service-day-weekday.raw.bin')[1]; H=np.fromfile(f'data/{c}/built/hops-weekday.bin',dtype='<i4',offset=32).reshape(-1,6); cov=s['hop_deutschlandticket']>0
    ids=[l.rstrip('\n').rsplit(',',3)[0] for l in open(f'data/{c}/built/trip-ids-weekday.txt')][1:]
    q=duckdb.connect(f'data/{c}/work/feed.duckdb',read_only=True); rows={r[0]:r[1:] for r in q.execute("select trip_id, coalesce(route_short_name,''), coalesce(agency_name,''), route_type, coalesce(route_long_name,'') from trips join routes using(route_id) left join agency using(agency_id)").fetchall()}
    k=collections.Counter()
    for t in np.unique(H[cov,4]).tolist(): r=rows.get(ids[t]) or rows.get(ids[t].strip('"')) or ('?'+ids[t][:20],); k[r[:3]]+=1
    print('##',c); [print('  ',n,x) for x,n in sorted(k.items(),key=lambda e:-e[1])]
