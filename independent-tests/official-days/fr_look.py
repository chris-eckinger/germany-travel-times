import json,sys
P=sys.argv[1];N=json.load(open(P+"_names.json"));f=lambda t:"%02d:%02d"%(t//60%24,t%60)
for q in sys.argv[2:]:
    a,b=q.split(">")
    print("##",q)
    for k in("weekday","friday","saturday","sunday"):
        L=set()
        for l in open(f"{P}_{k}.txt"):
            v=list(map(int,l.split()))
            if v[0]==2:continue
            n=[N[v[1]][0]]+[N[v[i]][0] for i in range(3,len(v),3)]
            ia=next((i for i,x in enumerate(n) if a.lower() in x.lower()),None)
            if ia is None:continue
            ib=next((i for i in range(ia+1,len(n)) if b.lower() in n[i].lower()),None)
            if ib:L.add(f(v[3*ia+5]//60)+"-"+f(v[3*ib+1]//60))
        print(k,len(L),*sorted(L))
