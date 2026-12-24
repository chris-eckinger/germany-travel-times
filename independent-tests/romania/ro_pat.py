import io,contextlib,sys,re
from datetime import date
from collections import Counter,defaultdict
S=sys.argv[1];ARG=list(sys.argv)
g={"__name__":"x"}
with contextlib.redirect_stdout(io.StringIO()):exec(open(S+"/ro_src.py").read(),g)
W=defaultdict(Counter);H=defaultdict(set)
for i,(d,n) in g["K2"].items():
    q=re.search(r"\d+",n)
    if q:
        for x in d:
            if "20270111"<=x<="20270207":W[q[0]][date(int(x[:4]),int(x[4:6]),int(x[6:])).weekday()+1]+=1
            if "20270101"<=x<="20270110":H[q[0]].add(x[4:])
import json
D=json.load(open(S+"/ro_trips.json"));key={}
for i in g["fi"]:
    q=re.search(r"\d+",g["K2"][i][1])
    if q:key[(*g["fi"][i][1:],*g["la"][i][1:])]=q[0]
O=defaultdict(set);N=D["names"]
for kd in("weekday","friday","saturday","sunday"):
    for t in D[kd]:
        k=(N[t[1][0]],t[1][2]//60%1440,N[t[-1][1]],t[-1][3]//60%1440)
        if k in key:O[key[k]].add(kd)
if len(ARG)>2:
    import gzip;O.clear()
    for kd in("weekday","friday","saturday","sunday"):
        for l in gzip.open(f"{ARG[2]}/trip-facts-{kd}.tsv.gz","rt"):
            q=re.search(r"\d+",l.split("\t")[2])
            if q:O[q[0]].add(kd)
for n in "10572 10573 11215 16077 18753 18756 6442 4076 4074 4061 9062 2065 1781".split():print(n,"source, 4 weeks from 11 Jan (1 = Monday):",dict(sorted(W[n].items())),"| 1-10 Jan:",sorted(H[n]),"| ours:",sorted(O[n]))
print("patterns in the source",Counter("".join(str(int(W[n][i]>0)) for i in range(1,8)) for n in W).most_common(30))
print("=== systematically")
h={"__name__":"x"};sys.argv=["x",S]
with contextlib.redirect_stdout(io.StringIO()):exec(open(S+"/ro_days.py").read(),h)
def book(n):
    v=set()
    for t in h["note"].get(n,()):
        m=re.fullmatch(r"\s*(Nu circul\S*|Circul\S*) ([îi]n )?zilele de ([1-7][\d, sşi]*?)(şi s|si s|, s|sis)?\.?\s*",t)
        if not m or m[4]:return None
        d=set(map(int,re.findall(r"[1-7]",m[3])));v.add(frozenset(d if not m[1].startswith("Nu") else set(range(1,8))-d))
    return next(iter(v)) if len(v)==1 else None
kinds={"weekday":4,"friday":5,"saturday":6,"sunday":7};T=Counter();bad=[];sh=Counter();rule=Counter();ps=defaultdict(Counter)
for n in W:
    b=book(n)
    if not b or n not in O:continue
    s={i for i in W[n]};pat=lambda x:"".join(str(int(i in x)) for i in range(1,8))
    for c in range(7):sh[c]+={(i-1+c)%7+1 for i in s}==b
    T["trains with a clear note"]+=1;T["source as in the book"]+=s==b
    exp={k for k,d in kinds.items() if d in b};o=O[n]
    if exp==o:T["ours right on all four kinds of day"]+=1
    else:T["ours wrong on some kind of day"]+=1;bad.append((pat(b),pat(s),n,sorted(exp),sorted(o),sorted(h["note"][n])));ps[pat(b)+" book, "+pat(s)+" source"]["ours "+",".join(sorted(o))]+=1
print(T,"source shifted by n days equals the book:",dict(sh))
for k,v in sorted(ps.items(),key=lambda x:-sum(x[1].values())):print(k,dict(v))
for b in sorted(bad)[:60]:print(*b[:5])
print("=== wider")
def book2(n):
    v=set()
    for t in h["note"].get(n,()):
        t=re.sub(r"\b([1-7])/[1-7]\b",r"\1",t)
        if re.search(r"Varianta|[îi]nchiderilor|începând|incepand",t):return None
        m=re.match(r"\s*(Nu circul\S*|Circul\S*) ([îi]n )?(zilele de )?((?:[1-7](?!\d|\.\d)[, ]*(?:şi |si |s[, ]*)*)+)",t)
        if not m or re.search(r"Nu circul|Circul",t[10:]) and re.search(r"zilele de",t[m.end():]):return None
        if re.search(r"Circul\S* [îi]n perioad",t):return None
        d=set(map(int,re.findall(r"[1-7]",m[4])));v.add(frozenset(d if not m[1].startswith("Nu") else set(range(1,8))-d))
    return next(iter(v)) if len(v)==1 else None
T=Counter();wrong=[];good={"0000011","0000001","0000010","1000011"}
pat=lambda x:"".join(str(int(i in x)) for i in range(1,8))
for n in W:
    b=book2(n)
    if not b or n not in O:continue
    s=set(W[n]);a={(i+1)%7+1 for i in s};mi={d for d in range(1,8) if ((9-(d-1))%7)+1 in s}
    T["compared"]+=1;T["source = book"]+=s==b;T["shift by 2 = book"]+=a==b;T["mirror = book"]+=mi==b
    exp={k for k,d in kinds.items() if d in b}
    if exp!=O[n]:wrong.append((pat(b),pat(s),n,pat(a)==pat(b),sorted(exp-O[n]),sorted(O[n]-exp)))
print(T,"ours differs from the book for",len(wrong),Counter((w[0],w[1],w[3]) for w in wrong).most_common(30))
miss=Counter();more=Counter()
for w in wrong:
    if w[3]:miss.update(w[4]);more.update(w[5])
print("where the shift explains the book: missing on",miss,"too many on",more)
# all trains: ours against the shifted source
A=Counter();ex=[];ka=Counter();kb=Counter()
for n in W:
    if n not in O:continue
    s=set(W[n]);
    if len(s)==7:continue
    a={(i+1)%7+1 for i in s};exp={k for k,d in kinds.items() if d in a};A["not daily"]+=1
    if exp!=O[n]:A["ours unlike the shifted source"]+=1;ex.append((pat(s),pat(a),n));ka.update(exp-O[n]);kb.update(O[n]-exp)
print(A,"missing",ka,"too many",kb);print(Counter(e[:2] for e in ex).most_common(25))
names={}
for k,q in key.items():names.setdefault(q,g["f"](k))
for w in wrong:
    if w[3]:print(w[2],names.get(w[2]),"| book",w[0],"| missing",w[4],"| too many",w[5])
print("=== DETAIL")
for w in sorted(wrong):
    n=w[2];print(n,"read",w[0],"source",w[1],"ours",sorted(O[n]),"|",names.get(n)," || ".join(t[:210] for t in sorted(h["note"][n])))
print("=== UNLIKE")
for e in ex:print(e[2],"source",e[0],"shifted",e[1],"ours",sorted(O[e[2]]),names.get(e[2])," || ".join(t[:130] for t in sorted(h["note"].get(e[2],()))))
