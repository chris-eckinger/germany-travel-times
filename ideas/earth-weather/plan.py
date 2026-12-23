import numpy as np,json,sys,struct
S=sys.argv[1]
def tiles():
    b=open(S+'/in/tiles.bin','rb').read();n=struct.unpack_from('<I',b,12)[0];o={}
    for e in range(n):
        at=64+40*e;nm=b[at:at+24].rstrip(b'\0').decode();c,off=struct.unpack_from('<II',b,at+28)
        if 'e7' in nm:o[nm]=np.frombuffer(b,'<i4',c,off)/1e7
    return o['latitude_e7'],o['longitude_e7']
la,lo=tiles();P=np.array(list(map(int,open(S+'/places.txt').read().split())))
xy=np.c_[la*110.6,lo*111.3*np.cos(np.radians(51))]
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.])
step=lambda v:np.searchsorted(B,v,'left')
H=np.zeros(24);H[6:22]=1/16
def field(f):
    m=np.memmap(S+'/out/'+f,'<u2','r').reshape(len(P),-1,24);return np.stack([m[p]@H for p in range(len(P))]).astype('f4')
def medoids(q,k,rng,tries=12):
    d=np.linalg.norm(q[:,None]-q[None],axis=2);best=None
    for _ in range(tries):
        c=rng.choice(len(q),k,replace=False)
        for _ in range(30):
            a=d[:,c].argmin(1);n=np.array([ (lambda i:i[d[np.ix_(i,i)].sum(0).argmin()])(np.where(a==j)[0]) if (a==j).any() else c[j] for j in range(k)])
            if (n==c).all():break
            c=n
        a=d[:,c].argmin(1);s=d[np.arange(len(q)),c[a]].sum()
        if best is None or s<best[0]:best=(s,c,np.bincount(a,minlength=k)/len(q))
    return best[1],best[2]
# plan: control tiles -> file; fit: weights for k places from the control searches alone
import subprocess
mode,kind,dr,k,m=sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]),int(sys.argv[6])
L=P[:49];q=xy[L];n=49;rng=np.random.default_rng(11);v=np.ones(n)/n
if mode=='plan':
    s=[rng.integers(len(xy))]
    while len(s)<m:
        c=rng.integers(len(xy),size=10*len(s)+10);s.append(c[np.linalg.norm(xy[c][:,None]-xy[s][None],axis=2).min(1).argmax()])
    print(*s)
else:
    z=np.concatenate([np.fromfile(f'{S}/out/c{kind}{dr}{i}','<u2').reshape(-1,49,24) for i in range(3)]).astype(float)
    B4=[range(6,10),range(10,16),range(16,20)];Z=np.stack([z[:,:,list(h)].mean(2) for h in B4],1).reshape(-1,49);Y=Z@v;R=np.eye(k)*(32*k)**2
    def fit(c):
        a=np.linalg.norm(q[:,None]-q[c][None],axis=2).argmin(1);w0=np.bincount(a,v,k);A=Z[:,c];K=np.linalg.solve(A.T@A+R,A.T);w=w0+K@(Y-A@w0);e=(Y-A@w)/(1-np.einsum('ij,ji->i',A,K));return np.sqrt((e**2).mean()),w,np.abs(e).mean()
    c,_=medoids(q,k,rng,8);b=fit(c)
    for _ in range(3):
        for i in range(k):
            for o in range(n):
                if o in c:continue
                d=c.copy();d[i]=o;x=fit(d)
                if x[0]<b[0]:b=x;c=d
    print('said',round(b[2],2),file=sys.stderr);print(*[f'{L[i]}:{w:.6f}' for i,w in zip(c,b[1])])
