"""Whole country: bus lines of the open map without a trip of ours, town by town, and how far the map can be trusted.
country.py <country, or country,additional set> <json of extract.py> <result.tsv> <outline of outline.py>: a line counts
if at least half of its stops lie inside the country.  Served: on some kind of day one trip calls (within 120 m) at half or more of the line's stops."""
import sys,os,re,json,glob,numpy as np
from collections import defaultdict
from scipy.spatial import cKDTree
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','planned-changes'))
import gaps
c,J,out,wkb=sys.argv[1:5];D=json.load(open(J));SKIP=re.compile(r'nacht|night|noct|flix|blablacar|ersatz|schienenersatz|\bsev\b|schul|school|scolaire|schüler|\brufbus|anruf|\bast\b|on.demand|demande|tad\b|festival|navette|museum|fernbus|discobus|wander|ski',re.I)
def days(c):
    c,*more=c.split(',')
    yield 'weekday',gaps.load(c)
    for m in more:
        for x in days(m):yield m+' '+x[0],x[1]
    old=gaps.glob.glob
    for k in('friday','saturday','sunday'):
        gaps.glob.glob=lambda p:old(p.replace('service-day-weekday',f'service-day-{k}').replace(f'{c}-weekday',f'{c}-{k}'))
        try:yield k,gaps.load(c)
        except IndexError:print('no file for',k)
        finally:gaps.glob.glob=old
G=defaultdict(list);TR=[]
for i,g,p,ways in D['lines']:
    p=np.unique(np.array(p,float).reshape(-1,2),axis=0)
    if len(p)<5:continue
    if g['route']!='tram' and not SKIP.search(g.get('name','')+' '+g.get('service','')+' '+g.get('bus','')) and g.get('on_demand')!='yes' and g.get('state') not in('proposed','alternate') and not re.match(r'^[NS]\d|^AST',g.get('ref','')):G[g.get('ref') or g.get('name','?')[:40],g.get('operator') or g.get('network') or '?'].append(p)
    TR.append(p)
import shapely;land=shapely.from_wkb(open(wkb,'rb').read());shapely.prepare(land);inside=lambda p:shapely.contains_xy(land,p[:,1],p[:,0]).mean()>=.5
G={g:[p for p in L if inside(p)] for g,L in G.items()};G={g:L for g,L in G.items() if L};D['towns']=[x for x in D['towns'] if inside(np.array([[x[3],x[4]]]))]
best=defaultdict(dict);dead={};trust=[]
for kind,(s,t,T,a,b,dep,arr,fl) in days(c):
    n=len(s['latitude_e7']);la,lo=s['latitude_e7']/1e7,s['longitude_e7']/1e7;f=111195*np.cos(np.radians(np.median(la)));xy=lambda q:np.c_[q[:,0]*111195,q[:,1]*f]
    st=np.r_[a[(fl&1)>0],b[(fl&2)>0]];tr=np.r_[T[(fl&1)>0],T[(fl&2)>0]];k=np.unique(st*(T.max()+1)+tr);st,tr=k//(T.max()+1),k%(T.max()+1);off=np.searchsorted(st,np.arange(n+1))
    use=np.flatnonzero(off[1:]>off[:-1]);tree=cKDTree(xy(np.c_[la[use],lo[use]]))
    for g,L in G.items():
        if kind!='weekday' and max(best[g].values())>=.5:continue
        v=0
        for p in L:
            q=tree.query_ball_point(xy(p),120);X=[np.unique(np.concatenate([tr[off[use[i]]:off[use[i]+1]] for i in w])) for w in q if w]
            if X:v=max(v,np.unique(np.concatenate(X),return_counts=True)[1].max()/len(p))
        best[g][kind]=v
    if kind.endswith('weekday'):dead={g:min(dead.get(g,1),max((np.mean([not w for w in tree.query_ball_point(xy(p),120)]),len(p))[0] for p in L[:1]+sorted(L,key=len)[-1:])) for g,L in G.items()}
    if kind.endswith('weekday'):                                                          # the other way round: our own bus and tram trips among the drawn lines
        ln=np.repeat(np.arange(len(TR)),[len(p) for p in TR]);xyL=xy(np.concatenate(TR));tl=cKDTree(xyL);near=[np.unique(ln[w]) if w else ln[:0] for w in tl.query_ball_point(xy(np.c_[la,lo]),120)]
        o=np.argsort(tr,kind='stable');to,so=tr[o],st[o];e=np.searchsorted(to,np.arange(T.max()+2));P=defaultdict(int)
        for i in np.flatnonzero(t['trip_mode']==0):
            if e[i+1]-e[i]>=5:P[so[e[i]:e[i+1]].tobytes()]+=1
        ok=al=0
        for q,m in P.items():
            z=np.concatenate([near[i] for i in np.frombuffer(q,so.dtype)]);al+=m
            if len(z) and np.unique(z,return_counts=True)[1].max()>=len(q)/so.itemsize/2:ok+=m
        trust.append(ok/al)
towns=[x for x in D['towns'] if x[1] in('city','town') or x[2]>=5000];TX=cKDTree(xy(np.array([[x[3],x[4]] for x in towns])));small=[x for x in D['towns']];SX=cKDTree(xy(np.array([[x[3],x[4]] for x in small])))
miss=defaultdict(list);every=defaultdict(int);only=0
for g,L in G.items():
    p=np.concatenate(L);d,i=TX.query(xy(p));h=np.bincount(i[d<3500],minlength=len(towns)) if (d<3500).any() else np.zeros(len(towns));k=int(h.argmax())
    share=h[k]/len(p);own=share>=.5                                              # a town line: half of its stops around this one town
    if h[k]==0:
        d,i=SX.query(xy(p));k=-1-int(np.bincount(i).argmax())
    every[k]+=1;v=best[g]
    if max(v.values())<.5:miss[k].append((g,own,max(v.values()),dead[g],p))
    elif max((x for k,x in v.items() if k.endswith('weekday')),default=0)<.5:only+=1
A=sum(map(len,miss.values()));strong=sum(x[3]>=.5 for v in miss.values() for x in v);print(f'{c}: {strong} lines with most stops unserved;',f'{len(G)} bus lines drawn with stops, {A} without a trip on any kind of day, {only} only at weekends or on Friday; our weekday bus and tram trips found among the drawn lines: {" and ".join(f"{x:.0%}" for x in trust)}')
with open(out,'w') as w:
    w.write('town\tresidents\tlatitude\tlongitude\tlines on the map\tmissing with us\tof these town lines\tof these with most stops unserved\tkm around the middle\tcompany: lines (share of the stops the best trip calls at, share nobody serves on a weekday)\n')
    for k,v in sorted(miss.items(),key=lambda q:-sum(x[3]>=.5 for x in q[1])*1000-len(q[1])):
        n,_,pop,y,x=towns[k] if k>=0 else small[-1-k];C=defaultdict(list)
        for (ref,op),own,m,l,_ in sorted(v,key=lambda z:z[0]):C[op].append(f'{ref} ({m:.0%}, {l:.0%})')
        r=np.hypot(*((np.concatenate([z[4] for z in v if z[3]>=.5] or [z[4] for z in v])-[y,x])*[111.2,111.2*np.cos(np.radians(y))]).T);r=min(10,max(3,int(np.ceil(np.quantile(r,.7)))))
        w.write(f"{n}\t{pop or ''}\t{y:.3f}\t{x:.3f}\t{every[k]}\t{len(v)}\t{sum(x[1] for x in v)}\t{sum(x[3]>=.5 for x in v)}\t{r}\t{'; '.join(o+': '+', '.join(z) for o,z in C.items())}\n".replace('\n','')+'\n')
