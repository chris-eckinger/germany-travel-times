# Idea 72: residents near the borders whose timetables are missing, and the gain by distance from the start. edge_near.py <scratch folder>: expects wt/prt/docs (a site) and edge/a.json, edge/c.json from edge.js, edge/a.json.near.npy from edge_read.py.
import json,sys,glob,numpy as np
S=sys.argv[1]; P=S+'/wt/prt/docs/'
def pts(x):
    if isinstance(x,(list,tuple)):
        if len(x)==2 and all(isinstance(z,(int,float)) for z in x): yield x
        else:
            for y in x: yield from pts(y)
    elif isinstance(x,dict):
        for y in x.values(): yield from pts(y)
T=json.load(open(S+'/edge/a.json'))['tiles']; LA,LO=np.array(T['la']),np.array(T['lo'])
yy=((LA-47)*111.2/1.5).astype(int)+3; xx=((LO-5.5)*70/1.5).astype(int)+3; R=np.zeros((yy.max()+5,xx.max()+5),bool); R[yy,xx]=True
O=np.zeros_like(R); O[0,:]=O[-1,:]=O[:,0]=O[:,-1]=True
while True:
    N=O.copy(); N[1:]|=O[:-1]; N[:-1]|=O[1:]; N[:,1:]|=O[:,:-1]; N[:,:-1]|=O[:,1:]; N&=~R
    if (N==O).all(): break
    O=N
B=R&(np.roll(O,1,0)|np.roll(O,-1,0)|np.roll(O,1,1)|np.roll(O,-1,1)); q=np.argwhere(B); G=np.c_[(q[:,1]-3+.5)*1.5/70+5.5,(q[:,0]-3+.5)*1.5/111.2+47]
C=np.array([q for k in 'netherlands belgium luxembourg france czechia denmark'.split() for q in pts(json.load(open(glob.glob(P+'data/countries/'+k+'-outline*')[0])))],float)
C=C[(C[:,0]>5)&(C[:,0]<16)&(C[:,1]>47)&(C[:,1]<56)]
kx,ky=111.2*np.cos(np.radians(51)),111.2
def near(a,o,E):
    n=np.full(len(a),1e9)
    for i in range(0,len(E),50):
        e=E[i:i+50]; n=np.minimum(n,(((a[:,None]-e[None,:,1])*ky)**2+((o[:,None]-e[None,:,0])*kx)**2).min(1))
    return np.sqrt(n)
away=near(G[:,1],G[:,0],C)>4
PL=G[away&(G[:,0]>14.05)&(G[:,1]<53.93)&(G[:,1]>50.8)]; S_=G[away&(G[:,1]<48.95)]
sets={'Poland':PL,'Austria+Switzerland':S_}
print(len(G),{k:len(v) for k,v in sets.items()})
allD={}
for f in ('a','c'):
    D=json.load(open(f'{S}/edge/{f}.json')); T=D.pop('tiles'); allD.update(D)
la,lo,p=(np.array(T[k],float) for k in('la','lo','p'))
use=np.zeros(len(la),bool); r=allD['Göttingen']; use=(np.array(r['alone'])>0)&(p>0)
nr=np.load(S+'/edge/a.json.near.npy')
for k,E in sets.items():
    n=near(la[use],lo[use],E); print(k,{d:round(p[use][n<d].sum()/1e6,2) for d in(5,10,20)})
n=nr[use]; print('covered',{d:round(p[use][n<d].sum()/1e6,2) for d in(5,10,20)})
for name,r in allD.items():
    a,b=np.array(r['alone']),np.array(r['joined']); y,x=r['at']; d=np.hypot((la-y)*ky,(lo-x)*kx); ok=use&(a>0)&(b>0); g=a-b
    out=[]
    for u,v in((0,30),(30,100),(100,900)):
        m=ok&(d>=u)&(d<v); w=p[m].sum(); out.append(f"{u}-{v}km 5+:{100*p[m&(g>=5)].sum()/w:.1f}% 15+:{100*p[m&(g>=15)].sum()/w:.1f}% mean {np.average(g[m],weights=p[m]):.1f}")
    print(name,'|',' | '.join(out))
