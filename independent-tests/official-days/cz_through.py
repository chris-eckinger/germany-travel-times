# Usage: python3 -I cz_through.py <JR2027.zip> <list "number number days"> ; is each pair one train in the national file (its number changes on the way)?
import zipfile,re,sys,io,gzip
Z=zipfile.ZipFile(sys.argv[1]);want={}
for l in open(sys.argv[2]):
    a=l.split()
    if len(a)>1:want[a[0],a[1]]=a[2] if len(a)>2 else ""
seen={};single=set();n=0
for i in Z.infolist():
    if i.is_dir():continue
    x=Z.read(i)
    if x[:2]==b"\x1f\x8b":x=gzip.decompress(x)
    x=x.decode("utf-8","replace");n+=1
    if "<CZPTTCISMessage" not in x:continue
    loc=re.findall(r"<CZPTTLocation.*?</CZPTTLocation>",x,re.S);last=None;name=""
    for L in loc:
        m=re.search(r"<OperationalTrainNumber>(\d+)<",L);p=re.search(r"<PrimaryLocationName>(.*?)<",L)
        if m:
            o=m[1].lstrip("0");single.add(o)
            if last and o!=last[0]:seen.setdefault((last[0],o),(last[1],len(loc)))
            last=(o,p[1] if p else "")
        elif last and p:last=(last[0],last[1])
print("files",n,"changes of number in one train",len(seen))
yes=[k for k in want if k in seen];no=[k for k in want if k not in seen]
print("pairs",len(want),"one train",len(yes),"not one entry",len(no),"of these a number unknown",sum(a not in single or b not in single for a,b in no))
print("yes",[(k,seen[k][0]) for k in yes][:12]);print("no",no[:60])
