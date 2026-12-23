import os
import pickle,numpy as np,duckdb,collections
from scipy.spatial import cKDTree
W=os.environ['WORK']+'/';ways,rels,loc=pickle.load(open(W+'fer/fer.pkl','rb'))
K=np.cos(np.radians(51))*111320;xy=lambda a:np.array([(loc[r][1]*K,loc[r][0]*111200) for r in a if r in loc])
print(len(ways),len(rels));print(collections.Counter(t.get('foot','-') for _,t,_ in ways),collections.Counter(k for _,t,_ in ways for k in t if k in('interval','opening_hours','duration','motor_vehicle','seasonal','access','motorcar','bicycle')))
db=duckdb.connect(W+'g.duckdb',read_only=True)
H=np.array(db.execute("select distinct x.stop_lat::double,x.stop_lon::double,y.stop_lat::double,y.stop_lon::double from service_day_hops join stops x on x.stop_id=departure_station_id join stops y on y.stop_id=arrival_station_id where route_type=4").fetchall());HA=np.c_[H[:,1]*K,H[:,0]*111200,H[:,3]*K,H[:,2]*111200]
s=np.fromfile(W+'ko/c.bin',np.int32).reshape(-1,7)
st=np.array(db.execute("select stop_lat::double,stop_lon::double,stop_name from (select distinct x s from (select departure_station_id x from service_day_hops where kind='weekday' union select arrival_station_id from service_day_hops where kind='weekday')) join stops on stop_id=s order by s").fetchall(),object)
P=np.c_[st[:,1].astype(float)*K,st[:,0].astype(float)*111200];T=cKDTree(P);print(len(P))
out=[]
for i,t,r in ways:
    a=xy(r)
    if len(a)<2:continue
    L=np.hypot(*np.diff(a,axis=0).T).sum();d=np.hypot(*(a[0]-a[-1]))
    if t.get('foot')=='no' or t.get('access') in('private','no') or d<60 or L>12000:continue
    known=(((np.hypot(HA[:,0]-a[0][0],HA[:,1]-a[0][1])<900)&(np.hypot(HA[:,2]-a[-1][0],HA[:,3]-a[-1][1])<900))|((np.hypot(HA[:,2]-a[0][0],HA[:,3]-a[0][1])<900)&(np.hypot(HA[:,0]-a[-1][0],HA[:,1]-a[-1][1])<900))).any()
    car=t.get('motor_vehicle',t.get('motorcar',''))in('yes','designated')
    da,ia=T.query(a[0]);dz,iz=T.query(a[-1]);out.append((i,t,a,L,known,car,da,st[ia,2],dz,st[iz,2]))
print('usable',len(out),'known',sum(o[4] for o in out),'missing',sum(not o[4] for o in out),'missing with cars',sum(o[5] and not o[4] for o in out))
for o in sorted((o for o in out if not o[4] and o[5]),key=lambda o:-o[3]):
    t=o[1];print(o[0],(t.get('name') or '?')[:44],f"{o[3]:.0f} m",'|',t.get('duration'),t.get('interval'),'|',(t.get('opening_hours')or'-')[:80],'|',f"{o[7][:28]} {o[6]:.0f} m / {o[9][:28]} {o[8]:.0f} m")
pickle.dump(out,open(W+'fer/list.pkl','wb'))
