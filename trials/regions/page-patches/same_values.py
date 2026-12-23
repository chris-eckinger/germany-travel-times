import json,sys
for n in sys.argv[1:]:
    a,b=[json.load(open(f'e{x}_{n}.json')) for x in 'AP'];o=[]
    for x,y in zip(a,b):
        both=diff=only=other=0
        for p,q in zip(x,y):
            if not p or not q: only+=bool(p)!=bool(q); continue
            if p[0]!=q[0]: other+=1; continue
            if p[1] is None or q[1] is None: only+=p[1]!=q[1]; continue
            both+=1; diff+=p[1]!=q[1]
        o.append((both,diff,only,other))
    print(n,'compared',sum(q[0] for q in o),'DIFFERENT',sum(q[1] for q in o),'only one side has a value, per view',[q[2] for q in o],'other tile',sum(q[3] for q in o))
