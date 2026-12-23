"""Walk to our station point against the walk to the middle of the platform, on the same paths: compare.py <folder with st.json and osm.json> [table]"""
import sys,json,re,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra,connected_components
F=sys.argv[1];S=json.load(open(F+'/st.json'));E=json.load(open(F+'/osm.json'))['elements'];SPEED=4.8/3.6
OK=set('footway path pedestrian steps living_street residential service track unclassified tertiary tertiary_link secondary secondary_link primary primary_link cycleway bridleway crossing'.split())
N={e['id']:(e['lat'],e['lon']) for e in E if e['type']=='node'};W={e['id']:e for e in E if e['type']=='way'};R=[e for e in E if e['type']=='relation']
num=lambda v:[float(x) for x in re.findall(r'-?\d+\.?\d*',v or '')]
under=lambda t:any(x<0 for k in('layer','level') for x in num(t.get(k))) or t.get('tunnel') in('yes','building_passage') or t.get('location')=='underground'
def rail(t):
    if not(t.get('railway')=='platform' or t.get('public_transport')=='platform'):return False
    if any(t.get(k)=='yes' for k in('subway','light_rail','train')):return True
    return t.get('railway')=='platform' and not any(t.get(k)=='yes' for k in('tram','bus')) and t.get('highway')!='bus_stop'
plat=[];walk=[]
for w in W.values():
    t=w.get('tags',{})
    if rail(t):plat.append((w['nodes'],under(t)))
    if t.get('highway') in OK and t.get('foot') not in('no','private') and t.get('access') not in('no','private'):walk.append((w['nodes'],t['highway']=='steps',under(t),t['highway']))
for r in R:
    if rail(r.get('tags',{})):
        for m in r['members']:
            if m['type']=='way' and m['ref'] in W and m.get('role')!='inner':plat.append((W[m['ref']]['nodes'],under(r['tags'])))
ids=np.array(list(N));P=np.array([N[i] for i in ids]);ix={i:k for k,i in enumerate(ids.tolist())}
def edges(L,f=lambda x:1.):
    A=[];B=[];C=[]
    for w in L:
        k=[ix[n] for n in w[0] if n in ix];A+=k[:-1];B+=k[1:];C+=[f(w)]*(len(k)-1)
    return np.array(A,int),np.array(B,int),np.array(C,float)
def dist(a,b):
    d=(P[a]-P[b])*[111195,1];return np.hypot(d[...,0],d[...,1]*111195*np.cos(np.radians(P[a][...,0])))
def graph(A,B,L):
    o=np.lexsort((L,np.maximum(A,B),np.minimum(A,B)));u,v,l=np.minimum(A,B)[o],np.maximum(A,B)[o],L[o];k=np.r_[True,(u[1:]!=u[:-1])|(v[1:]!=v[:-1])]&(u!=v);return coo_matrix((np.maximum(l[k],.01),(u[k],v[k])),shape=(len(P),)*2).tocsr()
A,B,_=edges(walk);G=graph(A,B,dist(A,B)/SPEED)
def full(st):
    a,b,c=edges(walk,lambda w:st if w[1] else 1.);p,q,_=edges(plat);return graph(np.r_[a,p],np.r_[b,q],np.r_[dist(a,b)*c,dist(p,q)]/SPEED)
G1,G2=full(1.),full(2.5);comp=connected_components(G,False)[1];size=np.bincount(comp);street=np.zeros(len(P),bool)
for n,s,u,h in walk:
    if h in('residential','living_street','secondary','tertiary','unclassified','primary') and not u:street[[ix[i] for i in n if i in ix]]=1
out=[]
for c,i,la,lo,u in S:
    d=np.hypot((P[:,0]-la)*111195,(P[:,1]-lo)*111195*np.cos(np.radians(la)));big=size[comp]>=300
    k=np.flatnonzero(big&(d<500));n=k[d[k].argmin()];st=np.flatnonzero(street&(comp==comp[n])&(d>200)&(d<380))
    near=[(np.array(sorted({ix[x] for x in p if x in ix})),q) for p,q in plat];near=[(p,q) for p,q in near if len(p)>1 and d[p].min()<150]
    if not near or len(st)<5:out.append((c,i,None));continue
    st=st[np.random.default_rng(1).permutation(len(st))[:150]]
    ours=dijkstra(G,False,n)[st]+d[n]/SPEED;row=[]
    for g in(G1,G2):
        D=[];U=[]
        for p,q in near:
            m=P[p].mean(0);x=dijkstra(g,False,p)[:,st]
            if np.isfinite(x).all():D.append(x.mean(0));U.append(q)          # mean over the corners of the platform
        if not D:break
        D=np.array(D);row.append(D.mean(0))                                  # mean over the platforms
    if len(row)<2:out.append((c,i,None));continue
    f=np.isfinite(ours);out.append((c,i,len(D),np.mean(U),d[n],*[float(np.median((r-ours)[f])/60) for r in row]))
good=[o for o in out if o[2]];print(len(S),'stations, platform linked to the paths:',len(good))
g=np.array([o[2:] for o in good],float)
for name,k in(('all',g[:,0]>0),('platform below ground',g[:,1]>.5),('platform not below ground',g[:,1]<=.5)):
    for j,w in((3,'distance only'),(4,'stairs 2.5 times slower')):
        x=g[k,j];print(f'{name:27}{w:25} n {k.sum():3}  mean {x.mean():5.2f} min, middle {np.median(x):5.2f}, 1 in 10 under {np.percentile(x,10):5.2f}, 1 in 10 over {np.percentile(x,90):5.2f}')
if len(sys.argv)>2:
    for o in good:print(o[0],o[1],*[round(v,2) for v in o[2:]])
