# who pays: people from badly connected places, groups of 4 out of 18 stations
import numpy as np, sys; P = sys.argv[1]     # python3 connected.py <numbers of prepare.py>
N=open(P + '/order').read().split();T=np.fromfile(P + '/times.f32',np.float32).reshape(23,-1);r=np.random.default_rng(5);pop=np.fromfile(P + '/residents.u32',np.uint32).astype(float);st=np.fromfile(P + '/stations.i32',np.int32)
reach=np.array([np.average(np.minimum(T[i],1440),weights=pop) for i in range(18)])   # mean time to where people live
K=np.unique(np.concatenate([r.choice(T.shape[1],50000,p=pop/pop.sum()),st]));S=T[:,K];w=lambda n:(2*np.arange(n)+1)/n**2
G=[r.choice(18,4,False) for _ in range(400)];out={k:[[] for _ in range(18)] for k in ('average','fair','longest')};lon={k:0 for k in out};dest={k:0 for k in out}
for g in G:
  X=S[g];m=X.mean(0);R={'average':m,'fair':w(4)@np.sort(X,0),'longest':X.max(0)+m*1e-3};worst=reach[g].argmax()
  for k,s in R.items():
    x=X[:,s.argmin()];lon[k]+=x.argmax()==worst;dest[k]+=x.min()<15
    for a,b in zip(g,x):out[k][a].append(b)
o=reach.argsort()
print('place, mean time to a random resident, mean trip under average / short and fair / longest')
for i in o:print('%-13s %3.0f'%(N[i],reach[i]),*('%4.0f'%np.mean(out[k][i]) for k in out))
print('share of groups where the worst connected has the longest trip',{k:round(v/4) for k,v in lon.items()},'; meeting at somebody\'s station',{k:round(v/4) for k,v in dest.items()})
print('correlation reach, trip',{k:round(np.corrcoef(reach,[np.mean(out[k][i]) for i in range(18)])[0,1],2) for k in out})
