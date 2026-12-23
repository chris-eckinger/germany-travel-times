import sys; sys.path[:0]=['..']
sys.argv=['x','30']
src=open('plan.py').read(); exec(src.split('plan={k')[0])
plan=pickle.load(open('plan.pickle','rb')); bad=collections.Counter(); tot=0; moved=collections.Counter(); boards=0
for k in plan:
    for t in plan[k]:
        inputs.clear(); res,_=correct_trip(P,[list(x) for x in V[t]],False)
        lost={x[0]:x for x in inputs['now']}; [lost.pop(x[0],None) for x in res]
        on,off,at=set(),set(),collections.defaultdict(set)
        for p in plan[k][t]:
            for i,x in enumerate(p):
                if x[4] and any(y[5] for y in p[i+1:]): on.add(x[0]); at[x[0]].add(x[3])
                if x[5] and any(y[4] for y in p[:i]): off.add(x[0])
        boards+=len(at); moved.update(len(v) for v in at.values())
        last,first=V[t][-1][0],V[t][0][0]
        for s in lost:
            tot+=1; a,b=flags[t,s]
            later=any(flags[t,x[0]][1]!='1' for x in inputs['now'] if x[0]>s); before=any(flags[t,x[0]][0]!='1' for x in inputs['now'] if x[0]<s)
            if (a!='1' and later and s not in on) or (b!='1' and before and s not in off): bad[k,T[t][2],T[t][3]]+=1
print('lost calls',tot,'not served again',sum(bad.values()),bad.most_common(8),'| different departures per stop and journey',dict(moved))
