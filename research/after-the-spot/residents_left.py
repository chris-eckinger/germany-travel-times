# For research/after-the-spot.md: how many residents still fit after times to 1, 3, 5 and 10 spots. SPOTS_FOLDER: a working folder. Usage: residents_left.py <homes per group> [wide] [region] [local]
import os,json,numpy as np,sys
from scipy.spatial import cKDTree
W=os.environ['SPOTS_FOLDER']+'/'
N=int(sys.argv[1]);kindsel=sys.argv[2:]or['wide','region','local']
lat,lon=[np.fromfile(W+f'out/{n}.bin','<i4')/1e7 for n in('lat','lon')];pop=np.fromfile(W+'out/pop.bin','<u4').astype(np.int64)
c=np.cos(np.radians(51));xy=np.c_[lon*111.32*c,lat*110.57];tree=cKDTree(xy)
spots=json.load(open(W+'out/spots.json'));meta=json.load(open(W+'out/meta.json'));sxy=np.array([[s[2]*111.32*c,s[1]*110.57] for s in spots]);kinds=np.array(meta['kinds'])
M=[np.memmap(W+f'out/s{i}.bin',dtype='<u2',mode='r') for i in range(len(spots))]
rng=np.random.default_rng(11);prob=pop/pop.sum();KS=(1,3,5,10)
def cls(v,r):  # v tenths of minutes -> class; none stays apart
    return np.where(v==65535,-1,np.floor(v/10/r+0.5).astype(np.int32))
def around(p,r): return np.array(tree.query_ball_point(p,r),dtype=int)
def draw(cand): return int(rng.choice(cand,p=pop[cand]/pop[cand].sum()))
def stratum(i):
    p=pop[around(xy[i],5)].sum();return 'city' if p>=200000 else 'country' if p<20000 else 'between'
WAYS={'1 min':(1,0,None),'15 min':(15,0,None),'30 min':(30,0,None),'60 min':(60,0,None),
 '15 + avg15, 1 other':(15,1,15),'15 + avg15, 2 others':(15,2,15),'avg15 only, 1 other':(None,1,15),'avg15 only, 2 others':(None,2,15),'avg 1 min only, 1 other':(None,1,1),'avg 1 min only, 2 others':(None,2,1),'30 + avg30, 1 other':(30,1,30),'60 + avg60, 1 other':(60,1,60),'avg30 only, 1 other':(None,1,30),'avg30 only, 2 others':(None,2,30),'avg60 only, 1 other':(None,1,60),'avg60 only, 2 others':(None,2,60),'120 min':(120,0,None)}
R={}
for sc in kindsel:
    got={'city':0,'country':0,'between':0}
    while min(got[k] for k in(('city','country') if sc=='local' else got))<N:
        if sc=='local':
            a=meta['areas'][rng.integers(20)];st=a[0]
            if got[st]>=N: continue
            near=around(xy[a[1]],10 if st=='city' else 20);h=draw(near);S=np.arange(a[2],a[3]);oth=near
        else:
            h=int(rng.choice(len(pop),p=prob));st=stratum(h)
            if got[st]>=N: continue
            dist=np.hypot(*(sxy-xy[h]).T);S=np.flatnonzero((dist<(300 if sc=='wide' else 40))&((kinds=='cities') if sc=='wide' else (kinds!='local')))
            if len(S)<10: continue
            oth=around(xy[h],300 if sc=='wide' else 40)
        got[st]+=1;S=rng.permutation(S)[:10];O=[draw(oth) for _ in range(2)]
        local=np.zeros(len(pop),bool);local[around(xy[h],5)]=True
        V=[np.asarray(M[s]) for s in S]
        for w,(r,n,ra) in WAYS.items():
            idx=None
            for k,v in enumerate(V):
                x=v if idx is None else v[idx];ok=np.ones(len(x),bool)
                if r: ok&=cls(x,r)==cls(v[h:h+1],r)
                if ra:
                    o=sum(float(v[q]) for q in O[:n]);
                    if any(v[q]==65535 for q in O[:n]) or v[h]==65535: pass
                    else: ok&=(np.floor((x.astype(float)+o)/(n+1)/10/ra+0.5)==np.floor((float(v[h])+o)/(n+1)/10/ra+0.5))&(x!=65535)
                idx=np.flatnonzero(ok) if idx is None else idx[ok]
                if k+1 in KS: R.setdefault((sc,st,w,k+1),[]).append((pop[idx].sum(),pop[idx[local[idx]]].sum()))
f=lambda x:f'{int(x):>11,}'
for sc in kindsel:
  for st in('city','between','country'):
    if (sc,st,'15 min',1) not in R: continue
    print(f'\n== {sc} / {st}: residents left: median, lowest tenth, share under 1000 | within 5 km of the home: median')
    for w in WAYS:
        print(f'{w:26}',' || '.join(f'{f(np.median(a[:,0]))}{f(np.quantile(a[:,0],.1))}{np.mean(a[:,0]<1000)*100:4.0f}% |{f(np.median(a[:,1]))}' for a in(np.array(R[sc,st,w,k]) for k in KS)))
