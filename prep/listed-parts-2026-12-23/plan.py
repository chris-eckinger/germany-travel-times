import sys; sys.path[:0]=['..']
import pickle,collections,csv
import wrong_places as wp
from wrong_places import *
C=float(sys.argv[1])*60
V,S,flags,T,rec,present,act=pickle.load(open('look.pickle','rb'))
exec(open('sel.py').read().split("log=collections")[0].split("route=coll")[1].join(["route=coll",""]) ) if False else None
F=__import__('os').environ['FEED']+'/'
D={'weekday':['20270113','20261222'],'friday':['20270115','20261222'],'saturday':['20270116','20261219'],'sunday':['20270117','20261220']}
route=collections.defaultdict(set); want={v[1] for v in T.values()}
for r in csv.DictReader(open(F+'trips.txt',encoding='utf-8-sig')):
    if r['route_id'] in want: route[r['route_id']]|=act.get(r['service_id'],set())
P=Places({s:v for s,v in S.items()})
km=P.distance; way=lambda seg:sum(km(a[1],b[1]) for a,b in zip(seg,seg[1:]))/LISTED_DRIVES_KMH*3600
inputs={}; real=wp.drive_through
def spy(places,visits): inputs['now']=[list(v) for v in visits]; return real(places,visits)
wp.drive_through=spy
def extra(t):
    inputs.clear(); res,done=correct_trip(P,[list(x) for x in V[t]],False)
    if 'now' not in inputs: return []
    v=inputs['now']; lost={x[0] for x in v}-{x[0] for x in res}
    if not lost: return []
    cls=lambda x:(flags[t,x[0]][0]!='1',flags[t,x[0]][1]!='1')
    segs=[]                                   # [visits, lost, number of its minute]
    minute=0
    for i,x in enumerate(v):
        new=i==0 or x[2]//60!=v[i-1][2]//60
        minute+=new; l=x[0] in lost
        if segs and segs[-1][1]==l and way(segs[-1][0]+[x])<=C and (not new if l else True) and (new or cls(x)==cls(v[i-1])): segs[-1][0].append(x); segs[-1][3]=minute
        else: segs.append([[x],l,minute,minute])
    out=[]
    gaps=[i for i,s in enumerate(segs) if s[1]]
    for i,a in enumerate(segs):
        for j in range(i+1,len(segs)):
            b=segs[j]
            if not (a[1] or b[1] or any(i<g<j for g in gaps)): continue
            if not any(cls(x)[0] for x in a[0]) or not any(cls(x)[1] for x in b[0]): continue
            out.append([x+[cls(x)[0],False] for x in a[0]]+[x+[False,cls(x)[1]] for x in b[0]])
    # a lost piece that reaches nothing else still serves rides inside it
    for a in segs:
        if a[1] and any(cls(x)[0] and any(cls(y)[1] for y in a[0][i+1:]) for i,x in enumerate(a[0])): out.append([x+list(cls(x)) for x in a[0]])
    return out
def driven(piece):
    now,result,before=piece[0][3],[],None
    for x in piece:
        now=max(now+(km(before[1],x[1])/LISTED_DRIVES_KMH*3600 if before else 0),x[2])
        ar=x[2] if not before else math.ceil(now/60-1e-6)*60 if now>x[2] else x[2]
        result.append([x[0],x[1],ar,max(ar,x[3]),x[-2],x[-1]]); now=max(now,x[3]); before=x
    return result
plan={k:{} for k in D}; memo={}
for k in D:
    n=0
    for t in rec:
        a=act.get(T[t][0],set())
        ok=t in present[k] or not rec[t][0] and (D[k][0] in a or D[k][1] in a and D[k][0] not in route[T[t][1]] and T[t][1]!='3p2')
        if ok:
            if t not in memo: memo[t]=[driven(p) for p in extra(t)]
            if memo[t]: plan[k][t]=memo[t]
    tr=[p for ps in plan[k].values() for p in ps]
    print(k,'feed trips',len(plan[k]),'extra trips',len(tr),'hops',sum(len(p)-1 for p in tr),'longest min',max(p[-1][2]-p[0][3] for p in tr)//60)
print('most per trip',sorted(((len(m),T[t][2:]) for t,m in memo.items()),reverse=True)[:12])
pickle.dump(plan,open('plan.pickle','wb'))
