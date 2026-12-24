# For research/after-the-spot.md: chooses the spots. Needs towns.json (from web/) and, in out/, the tile files that times_to_spots.mjs writes first.
import os,json,numpy as np
W=os.environ['SPOTS_FOLDER']+'/'
lat,lon=[np.fromfile(W+f'out/{n}.bin','<i4')/1e7 for n in('lat','lon')];pop=np.fromfile(W+'out/pop.bin','<u4')
xy=np.c_[lon*111.32*np.cos(np.radians(51)),lat*110.57]
from scipy.spatial import cKDTree
tree=cKDTree(xy); near5=np.zeros(len(pop))
d=json.load(open(W+'towns.json'));S=[]
for k in('cities','towns'):
    a=b=0;s=d[k]['steps']
    for i,n in enumerate(d[k]['names']):
        a+=s[2*i];b+=s[2*i+1];la,lo=a/1000,b/1000
        if 47.2<la<55.1 and 5.8<lo<15.1:
            q=tree.query([lo*111.32*np.cos(np.radians(51)),la*110.57])[0]
            if q<1: S.append((n,la,lo,k))
print(len(S),sum(x[3]=='cities' for x in S))
rng=np.random.default_rng(7)
# local areas: 12 centres drawn by residents where many live, 8 where few live; ten spots each within 10 km (city) or 20 km (country), drawn by residents
def around(i,r): return np.array(tree.query_ball_point(xy[i],r))
areas=[];
while len(areas)<20:
    i=rng.choice(len(pop),p=pop/pop.sum());p=pop[around(i,5)].sum();want='city' if sum(a[0]=='city' for a in areas)<12 else 'country'
    if (want=='city')!=(p>=200000) or (want=='country' and p>=20000): continue
    if any(np.hypot(*(xy[a[1]]-xy[i]))<30 for a in areas): continue
    j=around(i,10 if want=='city' else 20);c=rng.choice(j,10,replace=False,p=pop[j]/pop[j].sum())
    areas.append((want,int(i),len(S),len(S)+10));S+=[(want+str(len(areas)),float(lat[x]),float(lon[x]),'local') for x in c]
json.dump([x[:3] for x in S],open(W+'out/spots.json','w'));json.dump(dict(kinds=[x[3] for x in S],areas=areas),open(W+'out/meta.json','w'));print(len(S))
