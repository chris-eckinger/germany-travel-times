# Which homes give the same colours at the towns seen in the picture? One place; two places (average), both only known to lie in their fields of about 2 km.
import os,json,numpy as np
from scipy.spatial import cKDTree
W=os.environ['SPOTS_FOLDER']+'/'
lat,lon=[np.fromfile(W+f'out/{n}.bin','<i4')/1e7 for n in('lat','lon')];pop=np.fromfile(W+'out/pop.bin','<u4').astype(np.int64)
c=np.cos(np.radians(51));xy=np.c_[lon*111.32*c,lat*110.57];tree=cKDTree(xy)
spots=json.load(open(W+'out/spots.json'));K=np.array(json.load(open(W+'out/meta.json'))['kinds']);T=np.flatnonzero(K!='local');sxy=np.array([[s[2]*111.32*c,s[1]*110.57] for s in spots])
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440])*10
print('loading');A=np.stack([np.fromfile(W+f'out/s{i}.bin','<u2') for i in T]);TX=sxy[T];ci=TX[:,None]
C=np.stack([np.searchsorted(B,a,side='left').astype(np.uint8) for a in A])   # colour of every town for every home
H=json.load(open(W+'eye/spots.json'));rng=np.random.default_rng(5)
fld=lambda i:(np.floor(lat[i]/.02),np.floor(lon[i]/.03));fy,fx=np.floor(lat/.02),np.floor(lon/.03)
VIEWS={'whole Germany':(0,2000),'region, 60 km around':(0,60),'place outside: 60 to 150 km away':(60,150)}
f=lambda x:f'{int(np.median(x)):>9,}{int(np.quantile(x,.1)):>8,}{np.mean(np.array(x)<1000)*100:4.0f}%'
for k in('city','between','country'):
    hs=[h[3] for h in H if h[0]==k]
    for v,(lo,hi) in VIEWS.items():
        out={'all':[], '90%':[]};two=[]
        for h in hs:
            d=np.hypot(*(TX-xy[h]).T);s=np.flatnonzero((d>=lo)&(d<hi));s=rng.permutation(s)[:400]
            if len(s)<5: continue
            miss=np.zeros(len(pop),np.uint16)
            for q in s: miss+=C[q]!=C[q,h]
            out['all'].append(pop[miss==0].sum());out['90%'].append(pop[miss<=.1*len(s)].sum())
            # two places
            near=np.array(tree.query_ball_point(xy[h],100));o=int(rng.choice(near,p=pop[near]/pop[near].sum()))
            a=np.flatnonzero((fy==fy[h])&(fx==fx[h]));b=np.flatnonzero((fy==fy[o])&(fx==fx[o]))
            s2=s[:200];truth=np.searchsorted(B,(A[s2,h].astype(float)+A[s2,o])/2)
            Pa=A[np.ix_(s2,a)].astype(float);Pb=A[np.ix_(s2,b)].astype(float);ok=np.zeros(len(a),bool)
            for j in range(len(b)): ok|=((np.searchsorted(B,(Pa+Pb[:,j:j+1])/2)!=truth[:,None]).mean(0)<=.1)
            two.append((pop[a[ok]].sum(),pop[a].sum()))
        two=np.array(two);print(f'{k:8}{v:34} one place, all colours {f(out["all"])} | 9 of 10 {f(out["90%"])} || two places, 9 of 10 {f(two[:,0])}  in the field {f(two[:,1])}',flush=True)
