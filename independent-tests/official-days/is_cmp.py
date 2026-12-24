# Icelandic rural lines: Strætó's official PDF of 17 Dec 2026 against the map, each column on each kind of day.
import re,sys,subprocess,html,glob
from collections import Counter
S=sys.argv[1];K=("weekday","friday","saturday","sunday");SH=60*int(sys.argv[2]);E={}
for k in K:
    E[k]=[]
    for l in open(f"{S}/iceland_our_{k}.txt"):
        v=list(map(int,l.split()));E[k].append({(v[2]//60+SH)%1440}|{(v[i+j]//60+SH)%1440 for i in range(3,len(v),3) for j in(1,2)})
R=Counter();n=0
for fn in sorted(glob.glob(S+"/off_dl/is/*.pdf")):
    b=subprocess.run(["pdftotext","-bbox",fn,"-"],capture_output=True,text=True).stdout;r0=fn.split("/")[-1][:-4]
    if r0 in("1","14"):continue
    for p in b.split("<page ")[1:]:
        W=[((float(a)+float(c))/2,(float(b)+float(d))/2,html.unescape(t)) for a,b,c,d,t in re.findall(r'<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">(.*?)</word>',p)]
        tx=" ".join(w[2] for w in W);kind="W" if "Weekdays" in tx else "S" if "Saturday" in tx.split("VA")[0] else "U" if "Sunday" in tx.split("VA")[0] else "?"
        leg={a:x for a,x in re.findall(r"\b([A-D]): ((?:Runs only on|Does not run on) (?:[A-Z][a-z]+days?,? ?(?:and )?)+)",tx)}
        cols=[]
        for x,y,t in sorted(W,key=lambda w:w[0]):
            m=re.fullmatch(r"([A-D]?)(\d{1,2}):(\d\d)([A-D]?)",t)
            if not m:continue
            c=next((c for c in cols if abs(c[0]-x)<9),None)
            if not c:c=[x,[],set()];cols.append(c)
            c[1].append((y,int(m[2])*60+int(m[3])));c[2]|={m[1]+m[4]}-{""}
        for x,y,t in W:
            if re.fullmatch("[A-D]",t) and cols:
                c=min(cols,key=lambda c:abs(c[0]-x))
                if abs(c[0]-x)<20 and y>90:c[2].add(t)
        for x,ev,fl in cols:
            t=[e[1] for e in sorted(ev)]
            if len(t)<3:continue
            exp={"W":{"weekday","friday"},"S":{"saturday"},"U":{"sunday"}}.get(kind,set())
            for f in fl:
                q=leg.get(f)
                if q and kind=="W":
                    a={"weekday"} if "Thursday" in q else set()
                    if "Friday" in q:a.add("friday")
                    exp=({"weekday","friday"}-a) if "Does not" in q else a
            got={k for k in ("weekday","friday","saturday","sunday") if max(sum(x in e for x in t)/len(t) for e in E[k])>=.85}
            rel={"W":{"weekday","friday"},"S":{"saturday"},"U":{"sunday"}}.get(kind,set());ok=got&rel==exp;R["same" if ok else "different"]+=1;R["with a rare day mark" if fl and leg else "plain"]+=1
            if not ok or (fl and leg):print("OK " if ok else "DIFF",r0,kind,"%d:%02d-%d:%02d"%(*divmod(t[0],60),*divmod(t[-1],60)),len(t),sorted(fl),[leg.get(f) for f in fl],"map",sorted(got&rel))
print(dict(R))
