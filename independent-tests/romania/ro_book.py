# Usage: node romania/ro_dump.mjs <work folder>, then python3 -I ro_book.py | ro_src.py | ro_days.py | ro_pat.py <work folder>; the folder holds ro_dl/b.html (pdftotext -bbox -f 11 of the book), ro_gtfs/r.zip (the source file) and copies of these scripts
import re,html,json,unicodedata,sys
from collections import defaultdict,Counter
S=sys.argv[1]
def norm(s):
    s=unicodedata.normalize("NFKD",s.replace("ş","s").replace("ţ","t"));s="".join(c for c in s if not unicodedata.combining(c)).lower()
    s=re.sub(r"\([^)]*\)","",s);s=re.sub(r"\b(hm|hc|h|po|pm|ram|p\.m|gr\.a|c)\b\.*","",s);return re.sub(r"[^a-z0-9]","",s)
pages=open(S+"/ro_dl/b.html",errors="ignore").read().split("<page ")[1:]
cols=[];kmx={}
for pn,p in enumerate(pages,11):
    W=[(float(a),float(b),float(c),float(d),html.unescape(t)) for a,b,c,d,t in re.findall(r'<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">(.*?)</word>',p)]
    W.sort(key=lambda w:((w[1]+w[3])/2,w[0]));rows=[]
    for w in W:
        y=(w[1]+w[3])/2
        if rows and abs(y-rows[-1][0])<2.2:rows[-1][1].append(w)
        else:rows.append([y,[w]])
    head=None
    for y,r in rows:
        r.sort();nums=[w for w in r if re.fullmatch(r"\d{2,5}[A-Z]?(-\d)?",w[4])];
        if len(nums)==len(r) and nums and all(len(w[4])>=(3 if len(nums)>0 and nums[0][0]<120 else 2) for w in nums):
            head=[dict(page=pn,no=w[4],x=(w[0]+w[2])/2,ev=[]) for w in nums];cols+=head;continue
        if head is None:continue
        tm=[w for w in r if re.fullmatch(r"\d\d\.\d\d",w[4])]
        if not tm:continue
        side="mid" if min(t[0] for t in tm)<130 else "left"
        dig=[w for w in r if re.fullmatch(r"\d{1,3}",w[4])]
        if not dig:continue
        if side=="left":
            if dig[0][0]>tm[0][0] or r[0] is not dig[0]:continue
            if dig[0][2]>kmx.setdefault(pn,dig[0][2])+4:continue
        txt=[w[4] for w in r if w not in tm and w not in dig and not re.fullmatch(r"[-|]|[poqtx]|tp|to|op",w[4]) and w[0]>(0 if side=="mid" else dig[0][0])]
        left=[dig[0]];name=norm(" ".join(txt))
        if not name:continue
        if len(txt)==1 and False:continue
        for t in tm:
            x=(t[0]+t[2])/2;c=min(head,key=lambda c:abs(c["x"]-x))
            if abs(c["x"]-x)<14:c["ev"].append((name,int(t[4][:2])*60+int(t[4][3:]),left[0][0]))
D=json.load(open(S+"/ro_trips.json"));N=[norm(x) for x in D["names"]]
idx=defaultdict(set);trips=[]
for k in("weekday","friday","saturday","sunday"):
    for t in D[k]:
        i=len(trips);trips.append((k,t));
        for a,b,l,r in t[1:]:
            idx[N[a],l//60%1440].add(i);idx[N[b],r//60%1440].add(i)
known=set(N);full=Counter();miss=[];hit=set();E=0;M=0;un=Counter()
for c in cols:
    ev=[(n,t) for n,t,x in c["ev"]]
    un.update(n for n,t in ev if n not in known);ev=[e for e in ev if e[0] in known]
    if len(ev)<2:continue
    cnt=Counter(i for e in ev for i in idx.get(e,()));full["columns"]+=1
    best=cnt.most_common(1)[0][1] if cnt else 0;E+=len(ev);M+=best
    for i,n in cnt.items():
        if n>=max(2,.8*len(ev)):hit.add(i)
    c["share"]=best/len(ev);c["n"]=len(ev)
    c["kinds"]=sorted({trips[i][0] for i,n in cnt.items() if n==best}) if best else []
    if best==len(ev):full["same to the minute"]+=1
    elif best>=.8*len(ev):full["80% or more"]+=1
    elif best>=max(2,.4*len(ev)):full["partly"]+=1
    else:full["none"]+=1
    if best<len(ev):miss.append(c)
print(dict(full),"times in the book",E,"found",M);print("names unknown",un.most_common(25))
W=[i for i,(k,t) in enumerate(trips) if k=="weekday"];print("our weekday trips",len(W),"in the book",sum(i in hit for i in W))
json.dump([dict(page=c["page"],no=c["no"],share=c["share"],n=c["n"],ev=c["ev"]) for c in miss],open(S+"/ro_miss.json","w"))
json.dump([ [trips[i][1][0],D["names"][trips[i][1][1][0]],trips[i][1][1][2]//60,D["names"][trips[i][1][-1][1]],trips[i][1][-1][3]//60] for i in W if i not in hit],open(S+"/ro_extra.json","w"))
print("---- OURS against the book, trip by trip, times shifted")
bi=defaultdict(set)
for ci,c in enumerate(cols):
    for n,t,x in c["ev"]:bi[n,t].add(ci)
byst=defaultdict(list)
for ci,c in enumerate(cols):
    for n,t,x in c["ev"]:byst[n].append((ci,t))
f=lambda t:"%02d:%02d"%(t//60%24,t%60)
stat=Counter();shifts=Counter();out=[]
bookn=set(byst)
for i in W:
    t=trips[i][1];ev=[(N[t[1][0]],t[1][2]//60%1440)]+[(N[b],r//60%1440) for a,b,l,r in t[1:]]+[(N[a],l//60%1440) for a,b,l,r in t[1:]]
    st={}
    for n,m in ev:st.setdefault(n,set()).add(m)
    st={n:v for n,v in st.items() if n in bookn}
    ok=sum(any((n,m) in bi for m in v) for n,v in st.items());un=Counter(ci for n,v in st.items() for ci in set().union(*[bi.get((n,m),set()) for m in v]))
    pages=set();b=un.most_common(1);share=b[0][1]/len(st) if b else 0
    # every station within 3 minutes of some single column
    near=Counter();dif=defaultdict(list)
    for n,v in st.items():
        for ci,tt in byst[n]:
            d=min(((tt-m+720)%1440-720 for m in v),key=abs)
            if abs(d)<=10:near[ci]+=1;dif[ci].append(d)
    # union of columns: stations whose time stands in any column
    u=ok/len(st) if st else 0
    k="all times in the book" if u>=.95 else "most (80%)" if u>=.8 else "partly" if u>=.4 else "hardly"
    stat[k]+=1
    if u<.8:
        q=near.most_common(1)[0] if near else (None,0);out.append((k,D["names"][t[1][0]],f(t[1][2]//60),D["names"][t[-1][1]],f(t[-1][3]//60),round(u,2),"mode%d"%t[0],"nearest column",cols[q[0]]["no"] if q[0] is not None else None,"p%s"%(cols[q[0]]["page"] if q[0] is not None else ""),round(q[1]/max(1,len(st)),2),Counter(dif[q[0]]).most_common(2) if q[0] is not None else ""))
print(dict(stat))
for o in out[:75]:print(*o)
