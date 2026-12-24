# Every trip of the official Czech bus timetable (JDF.zip) on a date, against the trips of the map on that kind of day.
import zipfile,io,csv,re,sys,json,unicodedata
from collections import Counter,defaultdict
from datetime import date
Z,OUR=sys.argv[1:3];DAYS={"weekday":date(2027,1,7),"friday":date(2027,1,8),"saturday":date(2027,1,9),"sunday":date(2027,1,10)}
def norm(s):
    s=unicodedata.normalize("NFKD",s);return re.sub(r"[^a-z0-9]","","".join(c for c in s if not unicodedata.combining(c)).lower())
dd=lambda s:date(int(s[4:]),int(s[2:4]),int(s[:2])) if re.fullmatch(r"\d{8}",s or "") else None
def rows(y,n):
    if n not in y:return []
    t=y[n].decode("cp1250","replace");return [r.split('","') for r in (l.strip().rstrip(";")[1:-1] for l in t.split("\r\n")) if r]
off={k:{} for k in DAYS};info={};bad=Counter();codes={}
z=zipfile.ZipFile(Z)
for f in z.namelist():
    try:q=zipfile.ZipFile(io.BytesIO(z.read(f)));y={i:q.read(i) for i in q.namelist()}
    except Exception as e:bad[type(e).__name__]+=1;continue
    fix={r[0]:r[1] for r in rows(y,"Pevnykod.txt")};nm={r[0]:(r[1],r[2],r[3]) for r in rows(y,"Zastavky.txt")}
    L={}
    for r in rows(y,"Linky.txt"):
        at={17:13,16:12,10:8}[len(r)];a,b=dd(r[at]),dd(r[at+1])
        L[r[0]]=(a,b,r[1],r[4] if len(r)>4 else "",r[5] if len(r)>5 else "")
    T=defaultdict(list)
    for r in rows(y,"Caskody.txt"):T[r[0],r[1]].append((r[4],dd(r[5]),dd(r[6]) or dd(r[5]),r[3]))
    st=defaultdict(list)
    for r in rows(y,"Zasspoje.txt"):
        g=lambda x:int(x[:2])*60+int(x[2:]) if re.fullmatch(r"\d{4}",x) else None
        at={15:10,12:9}.get(len(r),8);ts=[g(x) for x in r[at:at+2]]
        if ts[0] is None and ts[1] is None:continue
        st[r[0],r[1]].append((int(r[2]),nm.get(r[3],("","","")),ts[0],ts[1]))
    for r in rows(y,"Spoje.txt"):
        k=(r[0],r[1])
        if k[0] not in L or len(st.get(k,()))<2:continue
        a,b,ln,mode,det=L[k[0]];c={fix.get(x) for x in r[2:12] if x};w=c&{"X","+","1","2","3","4","5","6","7"};tc=T.get(k,[])
        for kd,d in DAYS.items():
            if a and d<a or b and d>b:continue
            wd=str(d.isoweekday());run=not w or wd in w or ("X" in w and d.isoweekday()<6) or ("+" in w and d.isoweekday()==7)
            on=lambda t:any(x[0]==t and x[1] and x[1]<=d<=x[2] for x in tc)
            if any(x[0]=="1" for x in tc) and not on("1"):run=False
            wk=d.isocalendar()[1]%2
            if any(x[0]=="5" for x in tc) and not wk:run=False
            if any(x[0]=="6" for x in tc) and wk:run=False
            if any(x[0]=="3" for x in tc):run=on("3")
            if on("4"):run=False
            if on("2"):run=True
            if run:
                s=sorted(st[k],reverse=int(re.sub(r"\D","",k[1]) or 1)%2==0);off[kd][f,*k]=s
                info[f,*k]=("".join(sorted(w)) or "daily",sorted({x[0]+(x[3] or "") for x in tc}),ln,mode,det)
print("files unread",dict(bad))
for kd,v in off.items():
    with open(OUR+"_off_"+kd+".txt","w") as o:
        for k,q in v.items():o.write("|".join(k)+"\t"+info[k][0]+"\t"+" ".join(info[k][1])+"\t"+info[k][2].replace("\t"," ")+"\t"+info[k][4]+"\t"+";".join(",".join(n).replace(";"," ").replace("@"," ")+"@%s@%s"%("" if a is None else a,"" if d is None else d) for _,n,a,d in q)+"\n")
print({k:len(v) for k,v in off.items()})
