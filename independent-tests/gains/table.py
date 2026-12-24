import json,sys
d=json.load(open(sys.argv[1]));N=len(d["sample"]);avg=lambda x:sum(x)/24
for name,r in d["result"].items():
    if len(r)<6:continue
    m={c:[avg(x) for x in r[c]] for c in r};g=[a-b for a,b in zip(m["ooo"],m["TFA"])]
    print(f"\n{name}: {N} tiles; quicker >=1 min {sum(x>=1 for x in g)/N:.0%}, >=10 {sum(x>=10 for x in g)/N:.0%}, >=60 {sum(x>=60 for x in g)/N:.0%}; slower >=1 {sum(x<=-1 for x in g)/N:.1%}, >=10 {sum(x<=-10 for x in g)/N:.1%}; mean gain {sum(g)/N:.1f}")
    big=[i for i in range(N) if g[i]>=10]
    for lab,I in(("all",range(N)),("those >=10",big)):
        t=sum(g[i] for i in I);p=lambda a,b:sum(m[a][i]-m[b][i] for i in I)/t
        print(f"  {lab}: only walks to the stop {p('ooo','ooA'):.1%}; only changes on foot {p('ooo','oFo'):.1%}; only timetable {p('ooo','Too'):.1%}; walks together {p('ooo','oFA'):.1%}; timetable last {p('oFA','TFA'):.1%}")
    print("  >=10 with timetable alone:",sum(m['ooo'][i]-m['Too'][i]>=10 for i in range(N)),"tiles; big gains without the walks to the stop:",sum(m['ooo'][i]-m['ooA'][i]<g[i]/2 for i in big),"of",len(big))
    H=[sum(r['ooo'][i][h]-r['TFA'][i][h] for i in big)/len(big) for h in range(24)];print("  gain by hour of leaving, big ones:"," ".join(f"{x:.0f}" for x in H))
