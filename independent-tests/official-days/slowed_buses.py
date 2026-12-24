import json,math
from collections import Counter,defaultdict
S=__import__("sys").argv[1]+"/"
N=json.load(open(S+"joinN/germany_names.json"))
def km(a,b):a,b=N[a],N[b];return 111.195*math.hypot(a[1]-b[1],(a[2]-b[2])*math.cos(math.radians(a[1])))
def r(p,k):
    c=Counter()
    for l in open(S+f"join{p}/germany_{k}.txt"):
        if l[0]=="0":c[l]+=1
    return c
o,n=r("O","weekday"),r("N","weekday");g,w=list((o-n).elements()),list((n-o).elements())
P=lambda l:list(map(int,l.split()))
D=defaultdict(list)
for l in w:
    v=P(l);D[v[1],v[2]].append(v)
R=defaultdict(list);nomatch=0
for l in g:
    v=P(l);st=[v[1]]+v[3::3];d=sum(km(a,b) for a,b in zip(st,st[1:]));m=(v[-2]-v[2])/60
    q=[x for x in D[v[1],v[2]] if [x[1]]+x[3::3]==st[:len(x)//3]]
    if not q:nomatch+=1;continue
    x=max(q,key=len);full=len(x)==len(v);sx=st[:len(x)//3];dx=sum(km(a,b) for a,b in zip(sx,sx[1:]))
    R[N[st[0]][0],N[st[-1]][0]].append((d,m,len(st),d/max(m,.5)*60,dx/max((x[-2]-x[2])/60,.5)*60,full,(x[-2]-x[2])/60,v[2]))
print("gone",len(g),"new",len(w),"unmatched",nomatch)
A=[t for q in R.values() for t in q]
h=Counter(min(int(t[3]//10*10),200) for t in A);print("old km/h in straight lines:",sorted(h.items()))
print("new:",sorted(Counter(min(int(t[4]//10*10),200) for t in A).items()))
print("SLOWEST old speeds");
for key,q in sorted(R.items(),key=lambda i:i[1][0][3])[:22]:
    t=q[0];print(len(q),*key,"%.0f km %.0f min %d stops %.0f>%.0f km/h, new %.0f min%s"%(t[0],t[1],t[2],t[3],t[4],t[6],"" if t[5] else " split"))
print("MEDIAN")
z=sorted(R.items(),key=lambda i:i[1][0][3])
for key,q in z[len(z)//4::len(z)//14]:
    t=q[0];print(len(q),*key,"%02d:%02d"%(t[7]//3600,t[7]//60%60),"%.0f km %.0f min %d stops %.0f>%.0f km/h, new %.0f min%s"%(t[0],t[1],t[2],t[3],t[4],t[6],"" if t[5] else " split"))
