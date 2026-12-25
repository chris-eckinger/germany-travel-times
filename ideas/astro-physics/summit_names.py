"""Names for the summits, from the names of the background map (OpenFreeMap, OpenMapTiles, data from OpenStreetMap), spelt as the page's map does it.
    python3 -I summit_names.py points.json FOLDER_FOR_SQUARES names.json
points.json: summit_all.py. names.json: { region: [[name or "", class, and for a point beside a city its middle: latitude, longitude]] }. First squares of zoom 9; zoom 11 where a point has no name yet."""
import sys,json,math,os,time,gzip,urllib.request,concurrent.futures as cf
points=json.load(open(sys.argv[1]));folder=sys.argv[2]
P=[(r,i,p[1],p[2]) for r,v in points.items() for i,p in enumerate(v)]
ask=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"map-names/1.0","Accept-Encoding":"gzip"}),timeout=40)
address=json.loads(ask("https://tiles.openfreemap.org/planet").read() if 0 else (lambda b:gzip.decompress(b) if b[:2]==b"\x1f\x8b" else b)(ask("https://tiles.openfreemap.org/planet").read()))["tiles"][0]
def square(a,o,z):return int((o+180)/360*2**z),int((1-math.asinh(math.tan(math.radians(a)))/math.pi)/2*2**z)
def fetch(z,x,y):
    f=f"{folder}/{z}-{x}-{y}"
    if os.path.exists(f):return open(f,"rb").read()
    for wait in (1,4,15,None):
        try:
            b=ask(address.format(z=z,x=x,y=y)).read();b=gzip.decompress(b) if b[:2]==b"\x1f\x8b" else b;open(f,"wb").write(b);return b
        except urllib.error.HTTPError as e:
            if e.code in(404,204):return b""
            if e.code in(401,403):raise SystemExit("refused")
            if wait is None:raise
            time.sleep(wait)
        except Exception:
            if wait is None:raise
            time.sleep(wait)
def fields(b):
    at=0;n=len(b)
    def varint():
        nonlocal at
        v=s=0
        while True:
            c=b[at];at+=1;v|=(c&127)<<s;s+=7
            if c<128:return v
    while at<n:
        k=varint();t=k&7
        if t==0:yield k>>3,varint()
        elif t==2:l=varint();yield k>>3,b[at:at+l];at+=l
        elif t==5:yield k>>3,b[at:at+4];at+=4
        else:yield k>>3,b[at:at+8];at+=8
def packed(b):
    out=[];v=s=0
    for c in b:
        v|=(c&127)<<s;s+=7
        if c<128:out.append(v);v=s=0
    return out
def places(b,z,x,y):
    for k,layer in fields(b):
        if k!=3:continue
        L=list(fields(layer))
        if next(v for f,v in L if f==1)!=b"place":continue
        keys=[v.decode() for f,v in L if f==3];values=[];extent=next((v for f,v in L if f==5),4096)
        for f,v in L:
            if f==4:q=list(fields(v));values.append(q[0][1].decode() if q and q[0][0]==1 else (q[0][1] if q else None))
        for f,v in L:
            if f!=2:continue
            d=dict(fields(v));tags=packed(d.get(2,b""));T={keys[a]:values[c] for a,c in zip(tags[::2],tags[1::2])}
            if T.get("class") not in("city","town","village","suburb","hamlet","quarter","neighbourhood"):continue
            g=packed(d[4]);u=lambda n:(n>>1)^-(n&1);px=(x+u(g[1])/extent)/2**z;py=(y+u(g[2])/extent)/2**z
            name=T.get("name:latin") if "name:nonlatin" in T else T.get("name_en") or T.get("name")
            if name:yield T["class"],T.get("rank") if isinstance(T.get("rank"),int) else 99,name,math.degrees(math.atan(math.sinh(math.pi*(1-2*py)))),px*360-180
# How far a name reaches (km), and what comes first: a town 2 km away before a village 1 km away.
REACH={"city":4,"town":3,"village":2.2,"suburb":1.5,"hamlet":1.2,"quarter":1,"neighbourhood":.8};LEAST={"city":.25,"town":.4,"village":.7,"suburb":1,"hamlet":1.3,"quarter":1.5,"neighbourhood":1.8}
def distance(a,o,b,p):return math.hypot((a-b)*111.2,(o-p)*111.3*math.cos(math.radians(a)))
def run(open_points,z,classes):
    need={(x+dx,y+dy) for _,_,a,o in open_points for x,y in [square(a,o,z)] for dx in((0,) if z<11 else (0,)) for dy in (0,)};found={}
    with cf.ThreadPoolExecutor(6) as pool:
        for (x,y),b in zip(need,pool.map(lambda s:fetch(z,*s),need)):
            for one in places(b,z,x,y):found.setdefault((int(one[3]*20),int(one[4]*20)),[]).append(one)
    out={}
    for r,i,a,o in open_points:
        best=None
        for q in range(-1,2):
            for w in range(-2,3):
                for c,rank,name,b,p in found.get((int(a*20)+q,int(o*20)+w),[]):
                    d=distance(a,o,b,p)
                    if c in classes and d<=REACH[c]:
                        key=(d+.3)*LEAST[c]
                        if best is None or key<best[0]:best=(key,name,c)
        if best:out[r,i]=best[1:]
    if z==9:
        # the well-known town wins: a point beside a city (up to 10 km) moves to the middle of that city
        for r,i,a,o in open_points:
            if out.get((r,i),("",""))[1]=="city":continue
            best=None
            for q in range(-2,3):
                for w in range(-4,5):
                    for c,rank,name,b,p in found.get((int(a*20)+q,int(o*20)+w),[]):
                        d=distance(a,o,b,p)
                        if c=="city" and d<=10 and (best is None or d<best[0]):best=(d,name,b,p)
            if best:out[r,i]=(best[1],"city",round(best[2],5),round(best[3],5))
    print("zoom",z,":",len(need),"squares,",len(out),"of",len(open_points),"points named",flush=True);return out
got=run(P,9,("city","town"));got.update(run([p for p in P if p[:2] not in got],11,tuple(REACH)))
names={r:[list(got.get((r,i),("",""))) for i in range(len(v))] for r,v in points.items()};json.dump(names,open(sys.argv[3],"w"),ensure_ascii=False)
import collections;print(collections.Counter(v[1] for v in got.values()));print("moved to a city:",sum(len(n)>2 for v in names.values() for n in v),"no name:",sum(n[0]=="" for v in names.values() for n in v))
