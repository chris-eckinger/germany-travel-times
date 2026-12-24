import re,glob,sys,subprocess,html
from collections import Counter
S=sys.argv[1];D={"weekday":4,"friday":5,"saturday":6,"sunday":7};cols=[]
for i in (1,2,3,5,7,9,11,13,15,17):
    b=subprocess.run(["pdftotext","-bbox",f"{S}/off_dl/lv/{i}.pdf","-"],capture_output=True,text=True).stdout
    for p in b.split("<page ")[1:]:
        W=[(float(a),float(b),float(c),float(d),html.unescape(t)) for a,b,c,d,t in re.findall(r'<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">(.*?)</word>',p)]
        W.sort(key=lambda w:(w[1]+w[3])/2);rows=[]
        for w in W:
            y=(w[1]+w[3])/2
            if rows and abs(y-rows[-1][0])<3:rows[-1][1].append(w)
            else:rows.append([y,[w]])
        head=None;st=False
        for y,r in rows:
            r.sort();t=" ".join(w[4] for w in r)
            if t.startswith("Vilciena Nr"):head=[dict(file=i,no=w[4],x=(w[0]+w[2])/2,ev=[],note=[]) for w in r if re.match(r"\d{3,4}",w[4])];cols+=head;st=False;continue
            if not head or t.startswith("Ceļa"):continue
            T=[w for w in r if re.fullmatch(r"\d{1,2}\.\d\d",w[4])];near=lambda w:min(head,key=lambda c:abs(c["x"]-(w[0]+w[2])/2))
            if T:
                st=True
                for w in T:h,m=map(int,w[4].split("."));near(w)["ev"].append(h*60+m)
            elif not st:
                for w in r:
                    if w[4] not in("Piezīmes",) :near(w)["note"].append(w[4])
def days(n):
    s=" ".join(n)
    if "DARBD" in s:return set("12345")
    if "BRĪVD" in s:return set("67")
    d=set(re.findall(r"[1-7]",s));return d or set("1234567")
f=lambda t:"%d:%02d"%(t//60%24,t%60)
print("columns",len(cols))
for k,d in D.items():
    al=[]
    for l in open(f"{S}/lv_our_{k}.txt"):
        v=list(map(int,l.split()))
        if v[0]==2:al.append(({v[2]//60%1440}|{v[i+1]//60%1440 for i in range(3,len(v),3)}|{v[i+2]//60%1440 for i in range(3,len(v),3)},v))
    C=Counter()
    for c in cols:
        if len(c["ev"])<3:continue
        q=max(sum(t%1440 in e for t in c["ev"])/len(c["ev"]) for e,_ in al);runs=str(d) in days(c["note"]);C["runs" if runs else "does not run","on the map" if q>=.8 else "not on the map"]+=1
        if runs!=(q>=.8):print("  ",k,"file",c["file"],c["no"],f(c["ev"][0]),f(c["ev"][-1]),"note",c["note"],"best %.2f"%q)
    print("==",k,"map",len(al),dict(C))
