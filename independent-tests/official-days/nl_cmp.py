# Usage: python3 -I nl_cmp.py <dump prefix> <unpacked ns-latest.zip> ; the map's Dutch trains against the railway's IFF file
import json,sys,re
from collections import Counter,defaultdict
from datetime import date
P,F=sys.argv[1:3];N=json.load(open(P+"_names.json"));rd=lambda n:open(f"{F}/{n}",encoding="latin-1").read().splitlines()
import unicodedata
def norm(s):return re.sub("[^a-z0-9]","","".join(c for c in unicodedata.normalize("NFKD",s) if not unicodedata.combining(c)).lower().replace("centraal","").replace("station",""))
st={};
for l in rd("stations.dat")[1:]:
    p=l.split(",");st[p[1].strip()]=(p[-1].strip(),p[4].strip())
start=date(2026,12,21);fn={};cur=None
for l in rd("footnote.dat")[1:]:
    if l[0]=="#":cur=l[1:].strip()
    else:fn[cur]=l
mode={l[:4].strip():l[5:].strip() for l in rd("trnsmode.dat")[1:]};f=lambda t:"%02d:%02d"%(t//60%24,t%60);m=lambda s:int(s[:2])*60+int(s[2:])
T=[];t=None
for l in rd("timetbls.dat")[1:]:
    c=l[0]
    if c=="#":t=dict(no=[],foot=[],mode=[],ev=[]);T.append(t)
    elif c=="%":t["no"].append(l.split(",")[1])
    elif c=="-":t["foot"].append(l[1:].split(",")[0])
    elif c=="&":t["mode"].append(l[1:5].strip())
    elif c==">":p=l[1:].split(",");t["ev"].append((p[0].strip(),None,m(p[1])))
    elif c in ".":p=l[1:].split(",");t["ev"].append((p[0].strip(),m(p[1]),m(p[1])))
    elif c=="+":p=l[1:].split(",");t["ev"].append((p[0].strip(),m(p[1]),m(p[2])))
    elif c=="<":p=l[1:].split(",");t["ev"].append((p[0].strip(),m(p[1]),None))
nn=[norm(x[0]) for x in N]
def same(i,s):
    a=nn[i];b=norm(st.get(s,("?",""))[0]);return a==b or a.endswith(b) or b.endswith(a) or b in a
for k,d in(("weekday",date(2027,1,7)),("friday",date(2027,1,8)),("saturday",date(2027,1,2)),("sunday",date(2027,1,3))):
    day=(d-start).days;off=[x for x in T if fn[x["foot"][0]][day:day+1]=="1" and not re.search("bus|Bus|taxi|Taxi|Metro|Tram",mode.get(x["mode"][0],""))]
    ours=[]
    for l in open(f"{P}_{k}.txt"):
        v=list(map(int,l.split()))
        if v[0]==2:ours.append(v)
    ix=defaultdict(set)
    for j,v in enumerate(ours):
        for i in range(3,len(v),3):ix[v[i+1]//60%1440].add((j,v[i]))
    c=Counter();used=set();miss=[];part=[];md=Counter()
    for x in off:
        ar=[(s,a) for s,a,b in x["ev"] if a is not None];cn=Counter()
        for s,a in ar:
            for j in {j for j,q in ix[a%1440] if same(q,s)}:cn[j]+=1
        b=cn.most_common(1);sh=b[0][1]/len(ar) if b else 0;lab=(x["no"][0],"/".join(x["mode"]),x["ev"][0][0],f(x["ev"][0][2] or 0),x["ev"][-1][0],f(x["ev"][-1][1] or 0),round(sh,2))
        # a train split in the map counts through all its parts
        un=sum(any(same(q,s) for j,q in ix[a%1440]) for s,a in ar)/len(ar)
        used|={j for j,n in cn.items() if n>=min(3,len(ar)) or n==len(ar)}
        nl=[st.get(s,("",""))[1]=="NL" for s,a in ar]
        z="all arrivals equal" if un==1 else "80%+" if un>=.8 else "partly" if un>=.3 else "none"
        if z in("none","partly") and not any(nl):z+=" (abroad)"
        c[z]+=1
        if z in("none","partly"):miss.append((*lab,round(un,2)));md[x["mode"][0]]+=1
    ex=[v for j,v in enumerate(ours) if j not in used]
    print(k,d,"official",len(off),"map trains",len(ours),dict(c),"map only",len(ex),dict(md));print("   not or partly in the map",miss[::max(1,len(miss)//16)])
    print("   map only",[(N[v[1]][0],f(v[2]//60),N[v[-3]][0],f(v[-2]//60)) for v in ex[::max(1,len(ex)//16)]])
