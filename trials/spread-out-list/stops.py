import os
import duckdb,numpy as np,subprocess,sys,itertools
from scipy.spatial import cKDTree
W=os.environ['WORK']+'/';db=duckdb.connect(W+'g.duckdb',read_only=True)
st=np.array(db.execute("select stop_lat::double,stop_lon::double,stop_name from (select distinct x s from (select departure_station_id x from service_day_hops where kind='weekday' union select arrival_station_id from service_day_hops where kind='weekday')) join stops on stop_id=s order by s").fetchall(),object)
K=np.cos(np.radians(51))*111320;P=np.c_[st[:,1].astype(float)*K,st[:,0].astype(float)*111200];P.tofile(W+'pk/s.bin');N=st[:,2]
def eng(h):return subprocess.Popen([W+'pk/pk',W+'ko',W+'pk',str(h)],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
big,small=eng(300),eng(60)
def t(e,p):
    e.stdin.write(f'{p[0]} {p[1]}\n'.encode());e.stdin.flush();return np.frombuffer(e.stdout.read(4*len(P)),np.float32)
city=lambda la,lo:np.array([lo*K,la*111200])
H=dict(Frankfurt=(50.107,8.663),Stuttgart=(48.784,9.182),Mannheim=(49.479,8.470),Koeln=(50.943,6.959),Dortmund=(51.518,7.459),Hannover=(52.377,9.742),Hamburg=(53.553,10.007),Bremen=(53.083,8.814),Berlin=(52.525,13.369),Leipzig=(51.345,12.382),Dresden=(51.040,13.732),Nuernberg=(49.446,11.082),Muenchen=(48.140,11.558),Augsburg=(48.365,10.886),Kassel=(51.313,9.447),Erfurt=(50.973,11.038))
T={c:t(big,city(*x)) for c,x in H.items()}
near=15
def lists(s,k=10,cand=None):
    o=np.argsort(s,kind='stable');plain=o[:k];pick=[];cov=np.zeros(len(s),bool);tm=[]
    for i in o:
        if cov[i]:continue
        d=t(small,P[i]);cov|=(d<=near);cov[i]=True;pick.append(i);tm.append(d)
        if len(pick)==k:break
    return plain,np.array(pick),tm
if __name__=='__main__':
    R=[]
    for a,b in itertools.combinations(H,2):
        if not 40000<np.hypot(*(city(*H[a])-city(*H[b])))<230000:continue
        s=np.maximum(T[a],T[b])+.25*np.minimum(T[a],T[b]);pl,pk,tm=lists(s)
        good=s<=s.min()*1.15
        cp=np.zeros(len(s),bool)
        for i in pl[:10]:cp|=t(small,P[i])<=near
        ck=np.min(tm,0)<=near
        sp=lambda L:np.median([np.hypot(*(P[i]-P[j]))/1000 for i,j in itertools.combinations(L,2)])
        R.append((sp(pl),sp(pk),(good&cp).sum()/good.sum(),(good&ck).sum()/good.sum(),s[pl].mean()/s.min()-1,s[pk].mean()/s.min()-1));print(a,b,*np.round(R[-1],2),good.sum(),flush=True)
        if (a,b)==('Frankfurt','Stuttgart') or (a,b)==('Hannover','Hamburg'):
            for L in(pl,pk):print('   ',[(N[i][:30],round(float(T[a][i])),round(float(T[b][i]))) for i in L])
    print('median',np.round(np.median(R,0),2),len(R))
