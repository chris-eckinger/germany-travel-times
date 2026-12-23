import os
import pickle,re,numpy as np,datetime as D
from scipy.spatial import cKDTree
from opening_hours import OpeningHours
W=os.environ['WORK']+'/';import duckdb
db=duckdb.connect(W+'g.duckdb',read_only=True)
st=np.array(db.execute("select stop_lat::double,stop_lon::double,stop_name from (select distinct x s from (select departure_station_id x from service_day_hops where kind='weekday' union select arrival_station_id from service_day_hops where kind='weekday')) join stops on stop_id=s order by s").fetchall(),object)
K=np.cos(np.radians(51))*111320;P=np.c_[st[:,1].astype(float)*K,st[:,0].astype(float)*111200];T=cKDTree(P)
c=np.fromfile(W+'ko/c.bin',np.int32).reshape(-1,7);hop=set(zip(c[:,2].tolist(),c[:,3].tolist()));L=pickle.load(open(W+'fer/list.pkl','rb'))
def mins(s,d=None):
    if not s:return d
    p=re.findall(r'\d+',s)
    if ':' in s:return int(p[0])*60+int(p[1])
    return int(p[0]) if p else d
when=[D.datetime(2027,1,7,7,10),D.datetime(2027,1,7,11,25),D.datetime(2027,1,7,16,15)]
A=[];F=[];n=dict(known=0,hop=0,closed=0,unknown=0,far=0)
for i,t,a,ln,known,car,*_ in L:
    if not car or t.get('foot')=='no':continue
    if known:n['known']+=1;continue
    x=T.query_ball_point(a[0],1500);y=T.query_ball_point(a[-1],1500)
    x1=T.query_ball_point(a[0],900);y1=T.query_ball_point(a[-1],900);y0=set(y1)-set(x1);x0=set(x1)-set(y1)
    if any((p,q) in hop and (q,p) in hop for p in x0 for q in y0):n['hop']+=1;continue
    if not x or not y or set(x)==set(y):n['far']+=1;continue
    oh=t.get('opening_hours')
    try:state=[OpeningHours(oh).is_open(w) for w in when] if oh else None
    except Exception:state=None
    if state is not None and not all(state):n['closed']+=1;continue
    if state is None:n['unknown']+=1
    cross=mins(t.get('duration')) or ln/150+2;iv=mins(t.get('interval')) or (30 if ln>1500 else 10)
    if cross>60:continue
    k=len(F);F.append((i,t.get('name'),a.mean(0),ln,cross,iv,oh,state is not None))
    for p in x:
        for q in y:
            if p==q:continue
            w=lambda s,e:np.hypot(*(P[s]-e))*1.3/1.25
            if np.hypot(*(P[p]-P[q]))*1.3/1.25<(cross+iv/2)*60:continue
            s=int(w(p,a[0])+w(q,a[-1])+(cross+iv/2)*60);A+=[(p,q,s,k),(q,p,s,k)]
print(n,len(F),'ferries',len(A),'links');A=np.array(sorted(A),np.int32);np.searchsorted(A[:,0],np.arange(len(P)+1)).astype(np.int32).tofile(W+'fe/gi.bin');A[:,1:].tofile(W+'fe/g.bin')
q=np.fromfile(W+'ko/q.bin').reshape(-1,3);d,_=cKDTree(np.array([f[2] for f in F])).query(q[:,:2]);(d<30000).astype(np.int32).tofile(W+'fe/use.bin');print((d<30000).sum(),'places near');pickle.dump(F,open(W+'fe/F.pkl','wb'))
