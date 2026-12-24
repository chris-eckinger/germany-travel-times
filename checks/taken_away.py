"""Did an update of the timetables take something away?  python3 -I checks/taken_away.py <country-data before> <country-data now>

Per country, kind of day and company: trips and departures before and now, and the stops that had a service before and have none now. Only countries and days that differ are named.
"""
import sys,os,collections; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + "/../prep")
import numpy as np
from built_trips import Built, KINDS
tot=collections.Counter()
for c in sorted(os.listdir(sys.argv[1])):
    a,b=Built(f"{sys.argv[1]}/{c}/built"),Built(f"{sys.argv[2]}/{c}/built"); same=a.names==b.names
    for k in KINDS:
        r=[]
        for x in(a,b):
            d=x.days[k][1]; h=d["trip_hops"].astype(np.int64); t,s=collections.Counter(),collections.Counter()
            for f,n in zip(x.facts[k],h.tolist()): co=f.split("\t")[3]; t[co]+=1; s[co]+=n
            g=np.zeros(len(x.names),bool); g[d["hop_arrival_station"]]=True; g[d["trip_first_station"]]=True; r.append((t,s,g))
        (t0,s0,g0),(t1,s1,g1)=r
        if t0==t1 and s0==s1: continue
        lost=int((g0&~g1).sum()) if same else "stations differ"
        print(f"{c} {k}: trips {sum(t0.values()):,} > {sum(t1.values()):,}, departures {sum(s0.values()):,} > {sum(s1.values()):,}, stops without service now: {lost}, new: {int((g1&~g0).sum()) if same else '-'}")
        less=[(s1[x]-s0[x],x,s0[x],s1[x],t0[x],t1[x]) for x in set(s0)|set(s1) if s1[x]<s0[x]]
        for q in sorted(less)[:6]: print(f"      departures fewer: {q[1]}: {q[2]:,} > {q[3]:,} (trips {q[4]:,} > {q[5]:,})")
