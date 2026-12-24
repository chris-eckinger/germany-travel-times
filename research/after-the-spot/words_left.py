# For research/after-the-spot.md: how many residents still fit after words about fairness for 1, 3, 5 and 10 spots. SPOTS_FOLDER: a working folder. Usage: words_left.py <homes per group> [wide] [region] [local]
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
# words for the gap between the longest and the shortest trip of all people: (others, borders of the words in minutes)
WAYS={'2 words (30 min), 2 people':(1,(30,)),'2 words (60 min), 2 people':(1,(60,)),'3 words (30, 90), 2 people':(1,(30,90)),'2 words (30 min), 3 people':(2,(30,)),'2 words (60 min), 3 people':(2,(60,)),'3 words (30, 90), 3 people':(2,(30,90))}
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
        for w,(n,borders) in WAYS.items():
            idx=np.arange(len(pop));B=np.array(borders)*10
            for k,v in enumerate(V):
                o=[int(v[q]) for q in O[:n]];x=v[idx].astype(int);top,low=max(o),min(o)
                word=lambda t:np.where((t==65535)|(top==65535),99,np.searchsorted(B,np.maximum(t,top)-np.minimum(t,low)))
                idx=idx[word(x)==word(np.array([int(v[h])]))[0]]
                if k+1 in KS: R.setdefault((sc,st,w,k+1),[]).append((pop[idx].sum(),pop[idx[local[idx]]].sum()))
f=lambda x:f'{int(x):>11,}'
for sc in kindsel:
  for st in('city','between','country'):
    if (sc,st,'2 words (30 min), 2 people',1) not in R: continue
    print(f'\n== {sc} / {st}: residents left: median, lowest tenth, share under 1000 | within 5 km of the home: median')
    for w in WAYS:
        print(f'{w:26}',' || '.join(f'{f(np.median(a[:,0]))}{f(np.quantile(a[:,0],.1))}{np.mean(a[:,0]<1000)*100:4.0f}% |{f(np.median(a[:,1]))}' for a in(np.array(R[sc,st,w,k]) for k in KS)))
