# Estonian trains: official Elron tables (T = working days, L P = weekend) against the map.
import re,sys,subprocess,html
from collections import Counter
S=sys.argv[1];K=("weekday","friday","saturday","sunday");E={}
for k in K:
    E[k]=[]
    for l in open(f"{S}/estonia_our_{k}.txt"):
        v=list(map(int,l.split()))
        if v[0]==2:E[k].append({v[2]//60%1440}|{v[i+j]//60%1440 for i in range(3,len(v),3) for j in(1,2)})
print({k:len(E[k]) for k in K});C={}
for i in (1,2,4,5):
    b=subprocess.run(["pdftotext","-bbox",f"{S}/off_dl/ee/{i}.pdf","-"],capture_output=True,text=True).stdout
    for p in b.split("<page ")[1:]:
        W=[(float(a),float(b),float(c),float(d),html.unescape(t)) for a,b,c,d,t in re.findall(r'<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">(.*?)</word>',p)]
        W.sort(key=lambda w:(w[1]+w[3])/2);rows=[]
        for w in W:
            y=(w[1]+w[3])/2
            if rows and abs(y-rows[-1][0])<3:rows[-1][1].append(w)
            else:rows.append([y,[w]])
        head=None
        for y,r in rows:
            r.sort();t=[w[4] for w in r]
            if "Reisi" in t:
                head=[];cur=None
                for w in r[t.index("Reisi")+2:]:
                    if re.match(r"\d{2,3}",w[4]):cur=dict(f=i,no=w[4],x0=w[0],x1=w[2],ev=[],fl="");head.append(cur);C[len(C)]=cur
                    elif cur and w[0]-cur["x1"]<14:cur["fl"]+=w[4]+" ";cur["x1"]=w[2]
                continue
            if not head:continue
            for w in r:
                if re.fullmatch(r"\d{1,2}:\d\d",w[4]):
                    x=(w[0]+w[2])/2;c=min(head,key=lambda c:abs((c["x0"]+c["x1"])/2-x))
                    if abs((c["x0"]+c["x1"])/2-x)<25:h,m=map(int,w[4].split(":"));c["ev"].append(h*60+m)
R={}
for c in C.values():
    if len(c["ev"])<3:continue
    q=[max(sum(t in e for t in c["ev"])/len(c["ev"]) for e in E[k]) for k in K]
    f=c["fl"];exp="MF--" if re.search(r"\bT\b",f) else "--SU" if "LP" in f else "MFSU" if not re.search("[LPRK]",f) else f.strip()
    got="".join(a if x>=.8 else "-" for a,x in zip("MFSU",q));R.setdefault(exp,Counter())[got]+=1
    if got!=exp:print(c["f"],c["no"],f,"%d:%02d-%d:%02d"%(*divmod(c["ev"][0],60),*divmod(c["ev"][-1],60)),"official",exp,"map",got,["%.2f"%x for x in q])
print({k:dict(v) for k,v in R.items()})
