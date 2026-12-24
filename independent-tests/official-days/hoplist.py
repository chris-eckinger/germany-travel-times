import json,sys
from collections import Counter,defaultdict
A,B,k=sys.argv[1:4]
def read(p):
    N=[(n[0],round(n[1],3),round(n[2],3)) for n in json.load(open(p+"_names.json"))];c=Counter()
    for l in open(f"{p}_{k}.txt"):
        v=list(map(int,l.split()));t=[(N[v[1]],v[2])]+[(N[v[i]],v[i+1]) for i in range(3,len(v),3)];c[(v[0],tuple(t))]+=1
    return c
x,y=read(A),read(B);g,n=x-y,y-x;print(k,"trips",sum(x.values()),"gone",sum(g.values()),"new",sum(n.values()));f=lambda s:"%02d:%02d"%(s//3600%24,s//60%60)
D=defaultdict(list)
for (m,t),c in n.items():D[m,t[0]].append(t)
r=Counter()
for (m,t),c in g.items():
    o=[q for q in D.get((m,t[0]),[]) if q[-1][0]==t[-1][0]];key=(m,t[0][0][0],t[-1][0][0],"%.0f>%s"%((t[-1][1]-t[0][1])/60,"%.0f"%((o[0][-1][1]-o[0][0][1])/60) if o else "?"));r[key]+=1
for q,c in r.most_common(int(sys.argv[4])):print(c,*q)
