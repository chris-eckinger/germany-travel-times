# How far around its centre a city may be put in front of a stop's name: makes web/cities.json.
#     python3 reach.py <folder with stops.tsv, towns.json, areas.json, own.json, lau/lau2020.geojson>
# stops.tsv: latitude, longitude, train station, name of every stop. areas.json: area, residents and names from Wikidata (CC0), made by areas.py.
# The municipal boundaries of Eurostat are the test only (non-commercial terms, (c) EuroGeographics for the administrative boundaries); nothing of them is written out.
import json,re,unicodedata,math,collections,sys,pickle,os
import numpy as np, shapely
from scipy.spatial import cKDTree
W=sys.argv[1].rstrip('/')+'/'
def plain(t): return ''.join(c for c in unicodedata.normalize('NFD',t) if not unicodedata.combining(c)).lower()
lat=[];lon=[];name=[]
for l in open(W+'stops.tsv',encoding='utf8'):
    a,b,t,n=l.rstrip('\n').split('\t');lat.append(float(a));lon.append(float(b));name.append(n)
lat=np.array(lat);lon=np.array(lon)
t=json.load(open(W+'towns.json'))
def pts(g):
    la=lo=0;o=[]
    for n,a,b in zip(g['names'],g['steps'][::2],g['steps'][1::2]): la+=a;lo+=b;o.append((n,la/1000,lo/1000))
    return o
C,T=pts(t['cities']),pts(t['towns'])
if os.path.exists(W+'lau.pkl'): codes,sl,cl,names=pickle.load(open(W+'lau.pkl','rb'))
else:
    f=json.load(open(W+'lau/lau2020.geojson'))['features'];codes=[x['properties']['GISCO_ID'] for x in f];names=[x['properties']['LAU_NAME'] for x in f]
    tree=shapely.STRtree([shapely.from_geojson(json.dumps(x['geometry'])) for x in f])
    def where(lo,la):
        r=np.full(len(lo),-1);p,q=tree.query(shapely.points(lo,la),predicate='intersects');r[p]=q;return r
    sl=where(lon,lat);cl=where([x[2] for x in C+T],[x[1] for x in C+T]);pickle.dump((codes,sl,cl,names),open(W+'lau.pkl','wb'))
def key(i): 
    c=codes[i]; return 'London' if c.startswith('UK_E09') else c
print('stops',len(lat),'with municipality',int((sl>=0).sum()))
DUB=set('Artane-Whitehall|Ballyfermot-Drimnagh|Ballymun-Finglas|Cabra-Glasnevin|Clontarf|Donaghmede|Kimmage-Rathmines|North Inner City|Pembroke|South East Inner City|South West Inner City'.split('|'))
def group(i):
    c,n=codes[i],names[i];k=c[:2]
    if c.startswith('UK_E09'): return 'London'
    if k=='SK' and ' - mestsk' in n: return 'SK '+n.split(' - ')[0]
    if k=='BE' and c[3:5]=='21': return 'BE Brussels'
    if k=='PT': return c[:7]
    if k=='IE':
        if n in DUB: return 'IE Dublin'
        m=re.match(r'(\w+) City',n)
        if m: return 'IE '+m[1]
    if c in('DK_101','DK_147'): return 'DK Copenhagen'
    return c
G=[group(i) for i in range(len(codes))];U={g:j for j,g in enumerate(dict.fromkeys(G))};gi=np.array([U[g] for g in G]+[-1]);sg=np.where(sl>=0,gi[sl],-1);cg=np.where(cl>=0,gi[cl],-1)
def xyz(la,lo): la,lo=np.radians(la),np.radians(lo);return 6371*np.c_[np.cos(la)*np.cos(lo),np.cos(la)*np.sin(lo),np.sin(la)]
A=C+T;nc=len(C);P=xyz([x[1] for x in A],[x[2] for x in A]);S=xyz(lat,lon);ks=cKDTree(S)
own=json.load(open(W+'own.json'));wd=json.load(open(W+'areas.json'))
words=lambda t:re.sub(r'[\W_]+',' ',plain(t)).strip()
CI=[]
for j,(n,y,z,c) in enumerate(wd):
    c=[x for x in c if x[1]>0 and x[1]/max(x[0],.01)<30000]
    if not c: continue
    m=max(x[1] for x in c);c=[x for x in c if x[1]>=m/2];ar=min(x[0] for x in c);pop=min(x[1] for x in c)
    nat=[o for x in c for o in x[3].split('|') if o and re.match(r'[A-Za-zÀ-ž]',o)]
    base=re.split(r' \(| - |/| / | am | im | an der ',n)[0].strip()
    nn=own.get(n) or [n]
    extra=[*nn[1:],base,n]+[o for o in nat]
    if n in('Westminster','City of London','London'): nn=['London'];extra=[]
    if n=='Brussels': extra=['Brussel','Bruxelles']
    w=list(dict.fromkeys(words(o) for o in [nn[0],*extra]))
    w=[q for q in w if not any(q!=r and r in q for r in w)]
    CI.append(dict(j=j,n=nn[0],en=n,y=y,z=z,r=math.sqrt(min(ar,pop/1000)/math.pi),w=w))
print(len(CI),'renamed',[(c['en'],c['n']) for c in CI if c['en']!=c['n']])
PC=xyz([c['y'] for c in CI],[c['z'] for c in CI]);kc=cKDTree(PC);cg2=np.array([cg[c['j']] for c in CI]);n10=kc.query_ball_point(S,10);FL=[' '+words(n)+' ' for n in name]
kA=cKDTree(P);fl={}
def tw(k): return words(re.split(r' \(| - |/| / | am | im | an der ',A[k][0])[0])
half=[];inner=[]
for i,c in enumerate(CI):
    q=[k for k in kA.query_ball_point(PC[i],24) if k!=c['j'] and own.get(A[k][0],[A[k][0]])[0]!=c['n'] and np.linalg.norm(P[k]-PC[i])>.8]
    half.append(min([12]+[np.linalg.norm(P[k]-PC[i])/2 for k in q]))
    s_=ks.query_ball_point(PC[i],max(1,c['r']*.4));nm=sum(not any(' '+w in FL[x] for w in c['w']) for x in s_);inner.append(nm/max(1,len(s_)) if len(s_)>=10 else None)
nA=kA.query_ball_point(S,10);TW=[' '+tw(k)+' ' for k in range(len(A))]
def run(k,show=False):
    R=[round(min(c['r']*k,half[i]),1) if inner[i] is not None and inner[i]>=SH else 0 for i,c in enumerate(CI)];cand=collections.defaultdict(set)
    for i in range(len(CI)):
        for s in ks.query_ball_point(PC[i],R[i]): cand[s].add(i)
    st=collections.defaultdict(collections.Counter);bc=collections.defaultdict(lambda:[0,0]);ex=collections.defaultdict(list)
    for s,c in cand.items():
        if len({CI[i]['n'] for i in c})>1: continue
        i=min(c);o=FL[s]
        if any(' '+w in o for w in CI[i]['w']) or any(o.startswith(' '+w+' ') for z in n10[s] for w in CI[z]['w']): continue
        q=codes[sl[s]][:2] if sl[s]>=0 else '--';bad=sl[s]>=0 and sg[s]!=cg2[i];st[q]['a']+=1;st[q]['w']+=bad;bc[i][0]+=1;bc[i][1]+=bad
        if bad: ex[i].append((name[s],names[sl[s]]))
    t=sum(st.values(),collections.Counter());print(k,'added',t['a'],'wrong %.2f%%'%(100*t['w']/t['a']))
    if show: 
        print({q:(v['a'],'%.1f%%'%(100*v['w']/v['a'])) for q,v in sorted(st.items(),key=lambda x:-x[1]['a'])})
        for i,(a,w) in sorted(bc.items(),key=lambda x:-x[1][1])[:22]: print(CI[i]['n'],R[i],a,w,ex[i][:3])
    return R

def wrongs(R):
    cand=collections.defaultdict(set);bc=collections.defaultdict(lambda:[0,0])
    for i in range(len(CI)):
        if R[i]>0:
            for s in ks.query_ball_point(PC[i],R[i]): cand[s].add(i)
    for s,c in cand.items():
        if len({CI[i]['n'] for i in c})>1: continue
        i=min(c);o=FL[s]
        if any(' '+w in o for w in CI[i]['w']) or any(o.startswith(' '+w+' ') for z in n10[s] for w in CI[z]['w']): continue
        bc[i][0]+=1;bc[i][1]+=bool(sl[s]>=0 and sg[s]!=cg2[i])
    return bc
SH=.5;tiers=[.6,.45,.3,.2,0];lv=[0]*len(CI)
for r in range(6):
    R=[round(min(c['r']*tiers[lv[i]],half[i]*(1 if lv[i]==0 else tiers[lv[i]]/.6)),1) if inner[i] is not None and inner[i]>=SH else 0 for i,c in enumerate(CI)]
    bc=wrongs(R);bad=[i for i,(a,w) in bc.items() if w>.01*a]
    a=sum(x[0] for x in bc.values());w=sum(x[1] for x in bc.values());print(r,'added',a,'wrong %.2f%%'%(100*w/a),'failing',len(bad))
    if not bad: break
    for i in bad: lv[i]=min(4,lv[i]+1)
R=[x if x>=.5 else 0 for x in R]
print('left out by test',[CI[i]['n'] for i in range(len(CI)) if lv[i]==4]);print('with reach',sum(x>0 for x in R))
# every city stays in the list (a name at the start shows that a stop is of another city), reach 0 = never put in front
json.dump({'cities':[[c['n'],round(c['y'],3),round(c['z'],3),x]+[w for w in c['w'] if w!=words(c['n'])] for c,x in zip(CI,R)]},open(W+'cities.json','w'),ensure_ascii=False,separators=(',',':'))
print({c['n']:x for c,x in zip(CI,R) if c['en'] in 'London Paris Prague Bucharest Stockholm Brussels Amsterdam Copenhagen Dublin Riga Munich Stuttgart Regensburg Glasgow Birmingham Liverpool Strasbourg Helsinki Oslo Madrid Vienna'.split()})
