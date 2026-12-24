# Area, residents and names of the cities of towns.json, from Wikidata (CC0): makes areas.json.
#     python3 areas.py <folder with towns.json>
import sys,json,subprocess,time,math,re,collections
W=sys.argv[1].rstrip('/')+'/';t=json.load(open(W+'towns.json'))['cities']
la=lo=0;C=[]
for n,a,b in zip(t['names'],t['steps'][::2],t['steps'][1::2]): la+=a;lo+=b;C.append((n,la/1000,lo/1000))
raw=[]
names=sorted({re.split(r' \(| - |/| / ',c[0])[0].strip() for c in C}|{c[0] for c in C}|{'City of Brussels','Brussels-Capital Region','Greater London','Dublin City','Halle','Gorzów Wielkopolski','Bielsko-Biała','Győr'})
for i in range(0,len(names),60):
    v=' '.join(json.dumps(n,ensure_ascii=False)+'@en' for n in names[i:i+60])
    q='''SELECT ?l ?x ?p ?area ?pop (GROUP_CONCAT(DISTINCT ?nl;separator="|") AS ?own) WHERE { VALUES ?l { %s } ?x rdfs:label ?l; wdt:P625 ?p; p:P2046/psn:P2046/wikibase:quantityAmount ?area. ?x wdt:P1082 ?pop. OPTIONAL { ?x wdt:P1705 ?nl } } GROUP BY ?l ?x ?p ?area ?pop'''%v
    for k in range(3):
        r=subprocess.run(['curl','-s','-m','90','-w','\n%{http_code}','-A','city-area-research/1.0 (one-time)','-H','Accept: application/sparql-results+json','--data-urlencode','query='+q,'https://query.wikidata.org/sparql'],capture_output=True,text=True).stdout
        body,_,code=r.rpartition('\n')
        if code=='200': break
        print(i,code,body[:80]);time.sleep(30)
    else: raise SystemExit('refused')
    raw+=[{k:x[k]['value'] for k in x} for x in json.loads(body)['results']['bindings']];time.sleep(3)
json.dump(raw,open(W+'wd.json','w'),ensure_ascii=False);print('rows',len(raw))

by=collections.defaultdict(list);out=[]
for x in raw: by[x['l']].append(x)
for n,y,z in C:
    c=[]
    for k in {n,re.split(r' \(| - |/| / ',n)[0].strip()}|({'Greater London'} if n in('London','Westminster','City of London') else set())|({'Brussels-Capital Region'} if n=='Brussels' else set()):
        for x in by[k]:
            p,q=map(float,x['p'][6:-1].split());d=math.hypot((q-y)*111.2,(p-z)*111.2*math.cos(math.radians(y)))
            if d<15: c.append((float(x['area'])/1e6,float(x['pop']),x['x'],x['own'],k,round(d,1)))
    out.append((n,y,z,c))
json.dump(out,open(W+'areas.json','w'),ensure_ascii=False)
