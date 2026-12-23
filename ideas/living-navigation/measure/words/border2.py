"""Control: the same comparison with the former border moved sideways. Reads border.npz, felt/hb14.bin and the state shapes of Natural Earth."""
import numpy as np, json
z=np.load('border.npz'); S,E,B,x,y,a=[z[k] for k in ('S','E','B','x','y','a')]; A=np.fromfile('felt/hb14.bin','<f4').reshape(-1,20000,6)
g=json.load(open('../geo/ne_10m_admin_1_states_provinces.geojson'))['features']; new={'Sachsen','Thüringen','Sachsen-Anhalt','Brandenburg','Mecklenburg-Vorpommern'}; P=[set(),set()]
for f in g:
    p=f['properties']
    if p['admin']!='Germany' or p['name']=='Berlin': continue
    G=f['geometry']; G=G['coordinates'] if G['type']=='MultiPolygon' else [G['coordinates']]
    for q in G:
        for r in q:
            for v in r: P[p['name'] in new].add((round(v[0],5),round(v[1],5)))
V=np.array(sorted(P[0]&P[1])); bx,by=V[:,0]*np.cos(np.radians(51))*111.32,V[:,1]*111.2; print('border points',len(V))
D=np.array([np.hypot(x[i]-bx,y[i]-by).min() for i in range(20000)])*np.where(E,-1,1); D[B|(S<0)]=np.nan
n=np.zeros(20000)
for i in range(0,20000,500): n[i:i+500]=((x[i:i+500,None]-x)**2+(y[i:i+500,None]-y)**2<100).sum(1)
R=[]
for k,h in enumerate(a):
    if np.isnan(D[h]): continue
    d=np.hypot(x-x[h],y-y[h]); m=np.flatnonzero((d>=10)&(d<50)&(A[k,:,0]<1e5)&~np.isnan(D)); R.append(np.c_[np.full(len(m),k),d[m],A[k,m,0],D[m],np.full(len(m),D[h]),np.log(n[m]),np.full(len(m),np.log(n[h]))])
k,d,t,D1,D2,l1,l2=np.concatenate(R).T; l=l1+l2; r=np.random.default_rng(6)
def fit(w):                                                            # minutes from distance and liveliness of both ends, on pairs that do not cross
    return np.c_[np.ones(w.sum()),d[w],d[w]**2,np.minimum(l1,l2)[w],np.maximum(l1,l2)[w],np.minimum(l1,l2)[w]**2,np.maximum(l1,l2)[w]**2,(d*l)[w]]
for o in (-60,-45,-30,-15,0,15,30,45,60,75):
    c=(D1-o)*(D2-o)<0; real=(D1*D2<0); near=(abs(D1-o)<50)&(abs(D2-o)<50); u=near&~c&(~real); w=near&c&((o==0)|~real)
    b=np.linalg.lstsq(fit(u),t[u],rcond=None)[0]; e=t[w]-fit(w)@b; G=[e[k[w]==q].mean() for q in np.unique(k[w])]; bs=[np.mean(r.choice(G,len(G))) for _ in range(500)]
    print('line moved %d km: pairs %d, extra minutes %.0f (per goal %.0f, %.0f to %.0f), goals %d; raw median crossing %.0f, not crossing %.0f'%(o,w.sum(),e.mean(),np.mean(G),*np.percentile(bs,[2.5,97.5]),len(G),np.median(t[w&(d>=20)&(d<30)]),np.median(t[u&(d>=20)&(d<30)])))
