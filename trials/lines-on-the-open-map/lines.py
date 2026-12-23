"""Bus lines the open map draws around a town, against the trips of our timetable: which are served by none of them?
lines.py <country> <list: name, latitude, longitude, tab-separated> <Overpass server> <folder for the answers>
A line counts as served if one trip calls (within 120 m) at half or more of its stops inside the circle of 4 km."""
import sys,os,json,time,urllib.request,urllib.parse,numpy as np
from collections import defaultdict
from scipy.spatial import cKDTree
sys.path.insert(0,os.environ.get('GAPS') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','planned-changes'))
import gaps
c,L,server,F=sys.argv[1:5];s,t,T,a,b,dep,arr,fl=gaps.load(c);la,lo=s['latitude_e7']/1e7,s['longitude_e7']/1e7
towns=[l.rstrip('\n').split('\t') for l in open(L)];near=np.zeros(len(la),bool)
for n,y,x in towns:near|=(abs(la-float(y))<.06)&(abs(lo-float(x))<.1)
at=defaultdict(set)
for x,y in((a,fl&1),(b,(fl>>1)&1)):
    m=near[x]&(y>0)
    for st,tr in zip(x[m].tolist(),T[m].tolist()):at[st].add(tr)
served=np.array(sorted(at));tot=[]
for n,y,x in towns:
    y,x=float(y),float(x);f=f'{F}/{n}.json'
    if not os.path.exists(f):
        q=f'[out:json][timeout:60];rel(around:3000,{y},{x})[type=route][route=bus]->.r;.r out body;node(r.r)(around:4000,{y},{x});out skel;'
        for k in range(2):
            try:d=urllib.request.urlopen(urllib.request.Request(server,urllib.parse.urlencode({'data':q}).encode(),{'User-Agent':'osm-study/1.0'}),timeout=40).read();open(f,'wb').write(d);break
            except Exception as e:time.sleep(2)
        else:print(n,'no answer');continue
    E=json.load(open(f))['elements'];N={e['id']:(e['lat'],e['lon']) for e in E if e['type']=='node'};cs=np.cos(np.radians(y))
    xy=lambda p:np.c_[p[:,0]*111195,p[:,1]*111195*cs];k=served[np.hypot((la[served]-y)*111195,(lo[served]-x)*111195*cs)<4500]
    tree=cKDTree(xy(np.c_[la[k],lo[k]])) if len(k) else None;G=defaultdict(list)
    for r in E:
        if r['type']!='relation':continue
        g=r['tags'];p=[N[m['ref']] for m in r['members'] if m['type']=='node' and m['ref'] in N]
        if len(p)<4 or any(w in (g.get('name','')+g.get('service','')+g.get('bus','')).lower() for w in('nacht','night','flix','ersatz','schul','school')) or 'on_demand' in g or g.get('state')=='proposed':continue
        W=defaultdict(int)
        if tree:
            for q in tree.query_ball_point(xy(np.array(p)),120):
                for tr in set().union(*[at[int(k[i])] for i in q]) if q else ():W[tr]+=1
        G[g.get('ref','?'),(g.get('operator') or g.get('network') or '?')[:38]].append((max(W.values(),default=0)/len(p),len(p)))
    best={g:max(v)[0] for g,v in G.items()};miss=sorted(g for g,v in best.items() if v<.5);tot.append((n,len(best),len(miss)))
    print(f'{n}: {len(best)} lines on the open map, {len(miss)} without a trip of ours:','; '.join(f'{r} ({o}, {best[r,o]:.0%})' for r,o in miss[:14]),flush=True)
