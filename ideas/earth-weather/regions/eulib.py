import numpy as np
import os;S=os.environ['WORK']+'/'   # the work folder: all/ (exported inputs), eu/ (results of bands), eu49, eunames
la=np.load(S+'eula.npy');lo=np.load(S+'eulo.npy');xy=np.c_[la*110.6,lo*111.3*np.cos(np.radians(54))].astype('f4')
L=np.array(list(map(int,open(S+'eu49').read().split())));names=[l.rsplit(' ',2)[0] for l in open(S+'eunames')]
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);step=lambda v:np.searchsorted(B,v,'left')
G=[(4,0,1),(3,1,2)]
def load(d,sub):   # d f/t; returns bands [place][tile][3], gap [place][tile]
    b=np.stack([np.memmap(f'{S}eu/{d}{t}.b','<u2','r').reshape(-1,3)[sub] for t in L]).astype('f4')/40
    g=np.stack([np.memmap(f'{S}eu/{d}{t}.g','u1','r')[sub] for t in L]).astype(bool)
    return b,g
W3=np.array([.4,.2,.4],'f4')
VIEWS={'all':(-90,90,-180,180),'germany':(47.3,55,6,15),'benelux':(49.5,53.6,2.6,7.2),'denmark':(54.8,57.8,8,12.7),'berlin 100km':(52.05,52.95,12.6,14.2),'czechia':(48.6,51,12.1,18.9)}
def within(v,la=la,lo=lo):
    a,b,c,d=VIEWS[v];return (la>a)&(la<b)&(lo>c)&(lo<d)
def spread(q,m,rng):
    s=[rng.integers(len(q))]
    while len(s)<m:
        c=rng.integers(len(q),size=10*len(s)+10);s.append(c[np.linalg.norm(q[c][:,None]-q[s][None],axis=2).min(1).argmax()])
    return np.array(s)
def medoids(q,k,rng,tries=8):
    d=np.linalg.norm(q[:,None]-q[None],axis=2);best=None
    for _ in range(tries):
        c=rng.choice(len(q),k,replace=False)
        for _ in range(30):
            a=d[:,c].argmin(1);n=np.array([(lambda i:i[d[np.ix_(i,i)].sum(0).argmin()])(np.where(a==j)[0]) if (a==j).any() else c[j] for j in range(k)])
            if (n==c).all():break
            c=n
        s=d[:,c].min(1).sum()
        if best is None or s<best[0]:best=(s,c)
    return best[1]
def fit(Z,q,k,rng,lam=32):   # Z rows (controls x bands) x places
    n=len(q);v=np.ones(n)/n;Y=Z@v;R=np.eye(k)*(lam*k)**2
    def one(c):
        a=np.linalg.norm(q[:,None]-q[c][None],axis=2).argmin(1);w0=np.bincount(a,v,k);A=Z[:,c];K=np.linalg.solve(A.T@A+R,A.T);w=w0+K@(Y-A@w0);e=(Y-A@w)/(1-np.einsum('ij,ji->i',A,K));return np.sqrt((e**2).mean()),w,np.abs(e).mean()
    c=medoids(q,k,rng);b=one(c)
    for _ in range(3):
        for i in range(k):
            for o in range(n):
                if o in c:continue
                d=c.copy();d[i]=o;x=one(d)
                if x[0]<b[0]:b=x;c=d
    return c,b[1],b[2]
