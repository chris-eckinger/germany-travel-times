# Slovak trains: the numbered day note of each train in the official line tables against the days on which the map has it.
import re,glob,sys,html
from collections import Counter,defaultdict
S=sys.argv[1];K=("weekday","friday","saturday","sunday")
DG={chr(int("f"+str(425+i),16)):str(i%10) for i in range(1,11)}
num=lambda t:"".join(DG[c] for c in t)
isnum=lambda t:len(t)==2 and t[0] in DG and t[1] in DG and num(t)>="41" and num(t)<"60"
E={}
for k in K:
    E[k]=[]
    for l in open(f"{S}/sk_our_{k}.txt"):
        v=list(map(int,l.split()))
        if v[0]==2:E[k].append({v[2]//60%1440}|{v[i+j]//60%1440 for i in range(3,len(v),3) for j in(1,2)})
CD={chr(int("f"+str(395+i),16)):i for i in range(1,8)}
M=defaultdict(lambda:defaultdict(list));N=Counter()
for fn in sorted(glob.glob(S+"/off_dl/sk/*.html")):
    for p in open(fn,errors="ignore").read().split("<page ")[1:]:
        W=[(float(a),float(b),float(c),float(d),html.unescape(t)) for a,b,c,d,t in re.findall(r'<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">(.*?)</word>',p)]
        T=[w for w in W if re.fullmatch("[\uf500-\uf520]?\\d{1,2}:\\d\\d",w[4])]
        vl=[w for w in W if w[4]=="Vlak"]
        if not T or not vl:continue
        ylast=max(w[3] for w in T);L=sorted((w for w in W if w[1]>ylast-1),key=lambda w:(round(w[1]/3),w[0]));leg={}
        st=[w for w in L if isnum(w[4])]
        colx=sorted({round(w[0]) for w in st});cx=[]
        for x in colx:
            if not cx or x-cx[-1]>40:cx.append(x)
        for i,x in enumerate(cx):
            cur=None;hi=cx[i+1]-3 if i+1<len(cx) else 1e9
            for w in L:
                if x-3<=w[0]<hi:
                    if isnum(w[4]) and w[0]<x+6:cur=num(w[4]);leg.setdefault(cur,[])
                    elif cur:leg[cur].append(w[4])
        for v in vl:
            hd=sorted(w for w in W if abs(w[1]-v[1])<2 and w[0]>v[2] and re.fullmatch(r"\d{2,5}",w[4]))
            yb=min([u[1] for u in vl if u[1]>v[1]+5],default=ylast+3)
            for j,h in enumerate(hd):
                r=h[2]+3;l=(hd[j-1][2]-7 if j else v[2]-1);l=max(l,h[0]-75)
                ev=[w for w in T if v[1]<w[1]<yb and abs(w[2]-h[2])<9]
                ev=[(lambda a:int(a[0])*60+int(a[1]))(re.sub("[\uf500-\uf520]","",w[4]).split(":")) for w in sorted(ev,key=lambda w:w[1])]
                nt={num(w[4]) for w in W if isnum(w[4]) and v[1]+8<w[1]<min(yb,ylast+2) and l<=w[0]<=h[0]-6}
                pl={w[4] for w in W if re.fullmatch("[\uf080-\uf08f\uf390-\uf408]+",w[4]) and v[1]+8<w[1]<min(yb,ylast+2) and l<=w[0]<=h[0]-6}
                if len(ev)<3:N["fewer than 3 times"]+=1;continue
                d="".join("MFSU"[i] if max(sum(t%1440 in e for t in ev)/len(ev) for e in E[k])>=.9 else "-" for i,k in enumerate(K))
                rows=sorted(w[1] for w in T if v[1]<w[1]<yb and abs(w[2]-h[2])<9)
                nw=[w for w in W if (isnum(w[4]) or re.fullmatch("[\uf087\uf088\uf396-\uf402]+",w[4])) and v[1]+8<w[1]<min(yb,ylast+2) and l<=w[0]<=h[0]-6]
                txt=" ".join(leg.get(num(nw[0][4]),["?"]) if isnum(nw[0][4]) else [nw[0][4]]) if nw else ""
                txt=re.split(" Linky| nie je",txt)[0]
                full=nw and len({w[4] for w in nw})==1 and min(w[1] for w in nw)<rows[0]+3 and max(w[1] for w in nw)>rows[-1]-3
                if nw and not full:N["note for a part of the route"]+=1;continue
                if len(set(ev))<4:N["short"]+=1;continue
                q=re.sub(r", nejde.*","",txt);exp=None
                if not nw or txt.startswith("nejde"):exp="MFSU"
                elif " od " in q or " do " in q:exp=None
                else:
                    D=set()
                    for a,b in re.findall("([\uf396-\uf402]) – ([\uf396-\uf402])",q):D|=set(range(CD[a],CD[b]+1))
                    for c in q:
                        if c in CD:D.add(CD[c])
                        if c=="\uf087":D|={1,2,3,4,5}
                        if c=="\uf088":D.add(7)
                    exp="".join(x if n in D else "-" for x,n in zip("MFSU",(4,5,6,7))) if D else None
                if exp is None:N["season note, not judged"]+=1;continue
                M[exp][d].append(f"{fn[-8:-5]}/{h[4]} {ev[0]//60}:{ev[0]%60:02d}-{ev[-1]//60%24}:{ev[-1]%60:02d} «{txt[:70]}»");N["judged"]+=1
rep={"\uf087":"[X]","\uf088":"[+]"}
for i in range(1,8):rep[chr(0xf400+i)]=f"[c{i}]"
rep={**rep}
print(N)
def pr(t):return "".join(rep.get(c,c if ord(c)<0xe000 or ord(c)>0xf8ff else "<%x>"%ord(c)) for c in t)
for n,x in sorted(M.items(),key=lambda x:-sum(map(len,x[1].values()))):
    print("official",n,"| map",{d:len(v) for d,v in x.items()})
    for d,v in x.items():
        if d!=n:
            for w in v[:int(sys.argv[2])]:print("     map",d,pr(w))
