import sys; sys.path[:0]=['..']
import duckdb,collections,datetime,csv,math,pickle
from wrong_places import *
from built_trips import Built,KINDS
c=duckdb.connect(); F=__import__('os').environ['FEED']+'/'
D={'weekday':['20270113','20261222','20270107'],'friday':['20270115','20261222','20270108'],'saturday':['20270116','20261219','20270102'],'sunday':['20270117','20261220','20270103']}
W=['monday','tuesday','wednesday','thursday','friday','saturday','sunday']; act=collections.defaultdict(set); al={d for v in D.values() for d in v}
for r in csv.DictReader(open(F+'calendar.txt',encoding='utf-8-sig')):
    for d in al:
        if r['start_date']<=d<=r['end_date'] and r[W[datetime.datetime.strptime(d,'%Y%m%d').weekday()]]=='1': act[r['service_id']].add(d)
for r in csv.DictReader(open(F+'calendar_dates.txt',encoding='utf-8-sig')):
    if r['date'] in al: (act[r['service_id']].add if r['exception_type']=='1' else act[r['service_id']].discard)(r['date'])
T={t:(s,ro,l,a) for t,s,ro,l,rt,a in c.execute("from 'badtrips.parquet'").fetchall()}
V=collections.defaultdict(list); S={}; flags={}
for t,sq,st,nm,la,lo,a,d,pu,dr in c.execute("from 'bad.parquet' order by trip_id,sq").fetchall():
    V[t].append([sq,st,a,d,nm,0]); S[st]=(nm,la,lo); flags[t,sq]=(pu,dr)
b=Built(__import__('os').environ['OLD_BUILT']); P=Places({s:(b.names[b.by_id[s]] if s in b.by_id else v[0],v[1],v[2]) for s,v in S.items()})
print('stations unknown to built',sum(s not in b.by_id for s in S))
rec={}
cnt=collections.Counter()
for t,v in V.items():
    if not listed(P,v): cnt['no list']+=1; continue
    res,done=correct_trip(P,[list(x) for x in v],False)
    lost={x[0] for x in v}-{x[0] for x in res}
    cnt[done[-1][0] if done else '-']+=1
    rec[t]=(res,lost,done)
print(cnt)
present={}
for k in KINDS:
    ids=collections.defaultdict(set)
    day=b.days[k][1]; beg,_,_=b.times(k)
    for i,f in enumerate(b.facts[k]):
        t=f.split('\t')[0]; base=t.split('#')[0]
        if base in rec: ids[base].add(i)
    present[k]=ids
    on=collections.Counter(); same=diff=0
    for t in rec:
        s=T[t][0]; main=D[k][0] in act[s]; fill=any(d in act[s] for d in D[k][1:])
        lost=bool(rec[t][1]); on[('present' if t in ids else 'absent'),('main' if main else 'fill' if fill else 'no'),('all lost' if not rec[t][0] else 'some lost' if lost else 'none lost')]+=1
        if t in ids:
            mine=sorted((b.by_id.get(x[1]),x[2]) for x in rec[t][0]); 
            got=[]
            for i in ids[t]:
                clock=int(day['trip_start_time'][i]); got.append((int(day['trip_first_station'][i]),clock))
                for h in range(beg[i],beg[i]+int(day['trip_hops'][i])):
                    if h>beg[i]: clock+=int(day['hop_dwell'][h])
                    clock+=int(day['hop_ride'][h]); got.append((int(day['hop_arrival_station'][h]),clock))
            if collections.Counter(x[0] for x in mine)==collections.Counter(x[0] for x in got): same+=1
            else:
                diff+=1
                if diff<4: print('DIFF',k,t,T[t],len(mine),len(got),[b.names[x[0]] for x in set(mine)-set(got)][:4],[b.names[x[0]] for x in set(got)-set(mine)][:4],rec[t][2][-1][0])
    print(k,dict(on),'stations as built',same,'different',diff)
pickle.dump((dict(V),S,flags,T,rec,{k:{t:sorted(v) for t,v in present[k].items()} for k in KINDS},dict(act)),open('look.pickle','wb'))
seen=set()
for t,(res,lost,done) in sorted(rec.items(),key=lambda x:-len(V[x[0]])):
    key=T[t][3]
    if lost and key not in seen:
        seen.add(key); g=[]
        for x in V[t]:
            m=x[2]//60
            if g and g[-1][0]==m: g[-1][1].append(x)
            else: g.append([m,[x]])
        print('==',T[t][2:],t,'lost',len(lost),'of',len(V[t]),'|',' || '.join(f"{m//60}:{m%60:02} n{len(x)} drive{sum(P.distance(p[1],q[1]) for p,q in zip(x,x[1:]))/40*60:.0f}min lost{sum(y[0] in lost for y in x)} pu{sum(flags[t,y[0]][0]!='1' for y in x)}/dr{sum(flags[t,y[0]][1]!='1' for y in x)} {x[0][4]}..{x[-1][4]}" for m,x in g)[:1200])
