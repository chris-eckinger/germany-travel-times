"""Which state each of the 20,000 homes lies in, and 440 destinations: 220 near the former border, 220 elsewhere. Reads all.npz, homes.npy, homes-*.bin and the state shapes of Natural Earth (10 m, public domain); writes border.npz, gborder.bin."""
import numpy as np, json
g=json.load(open('../geo/ne_10m_admin_1_states_provinces.geojson'))['features']
P={f['properties']['name']:f['geometry'] for f in g if f['properties']['admin']=='Germany'}; print(sorted(P))
z=np.load('../laser/all.npz'); h=np.load('homes.npy'); la,lo=z['s_latitude_e7'][h]/1e7,z['s_longitude_e7'][h]/1e7
def inside(ring):
    r=np.array(ring)[:,:2]; c=np.zeros(len(la),bool)
    for (x1,y1),(x2,y2) in zip(r[:-1],r[1:]):
        m=(y1>la)!=(y2>la)
        if m.any(): c[m]^=lo[m]<(x2-x1)*(la[m]-y1)/(y2-y1)+x1
    return c
S=np.full(len(h),-1); names=sorted(P)
for i,n in enumerate(names):
    G=P[n]; G=G['coordinates'] if G['type']=='MultiPolygon' else [G['coordinates']]
    c=np.zeros(len(h),bool)
    for q in G:
        for r in q: c^=inside(r)
    S[c]=i
print('without state',(S<0).sum()); E=np.isin(S,[names.index(n) for n in names if n in('Sachsen','Thüringen','Sachsen-Anhalt','Brandenburg','Mecklenburg-Vorpommern')]); B=S==names.index('Berlin'); print('east',E.sum(),'berlin',B.sum())
x,y=lo*np.cos(np.radians(51))*111.32,la*111.2
def near(a,b,R=50):
    o=np.zeros(len(a[0]),bool)
    for i in range(0,len(a[0]),500): o[i:i+500]=((a[0][i:i+500,None]-b[0])**2+(a[1][i:i+500,None]-b[1])**2<R*R).any(1)
    return o
W=~E&~B&(S>=0); nb=np.zeros(len(h),bool); nb[E]=near((x[E],y[E]),(x[W],y[W]),40); nb[W]=near((x[W],y[W]),(x[E],y[E]),40)
r=np.random.default_rng(6); off=np.fromfile('homes-off.bin','<i4'); Q=np.fromfile('homes-stop.bin','<i4'); Zs=np.fromfile('homes-sec.bin','<i4'); ok=np.diff(off)>0
a=np.r_[r.choice(np.flatnonzero(nb&E&ok),110,False),r.choice(np.flatnonzero(nb&W&ok),110,False),r.choice(np.flatnonzero(~nb&ok&~B),220,False)]
st=np.array([Q[off[i]+Zs[off[i]:off[i+1]].argmin()] for i in a],'<i4'); st.tofile('gborder.bin'); print(nb.sum(),(nb&E).sum())
np.savez('border.npz',S=S,E=E,B=B,x=x,y=y,a=a,names=names)
