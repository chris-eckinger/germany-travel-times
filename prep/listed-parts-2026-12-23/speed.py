import sys; sys.path[:0]=['..']
import pickle,numpy as np
from wrong_places import Places
V,S,flags,T,rec,present,act=pickle.load(open('look.pickle','rb')); plan=pickle.load(open('plan.pickle','rb')); P=Places(dict(S))
for k in plan:
    j=len(plan[k]); n=sum(map(len,plan[k].values())); fast=early=rides=dep=pairs=short=0; seen=set()
    for t,ps in plan[k].items():
        st={x[0]:x for x in V[t]}
        for p in ps:
            now=None
            for x in p: early+=x[2]<st[x[0]][2]; dep+=x[3]<st[x[0]][3]
            d=0
            for a,b in zip(p,p[1:]):
                rides+=1; d=P.distance(a[1],b[1]); fast+=(b[2]-a[3]+60)<d/40*3600       # whole minutes
            d=sum(P.distance(a[1],b[1]) for a,b in zip(p,p[1:])); short+=p[-1][2]-p[0][3]<d/40*3600-1
    print(k,'journeys of the file',j,'parts',n,'| calls earlier than stated',early,'departures earlier',dep,'| rides',rides,'faster than 40 km/h beyond the rounding to whole minutes',fast,'| parts faster than 40 km/h as a whole',short)
