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
def controls(X,m,rng):
    s=[rng.integers(len(X))]
    while len(s)<m:
        c=rng.integers(len(X),size=10*len(s)+10);d=np.linalg.norm(X[c][:,None]-X[s][None],axis=2).min(1);s.append(c[d.argmax()])
    return np.array(s)
same=lambda a,b:100*np.mean(step(a)==step(b))
parts=[range(6,9),range(9,16),range(16,20),range(20,24)]
f=sys.argv[2];m_=np.memmap(S+'/out/'+f,'<u2','r').reshape(len(P),-1,24)
Tp=np.stack([np.stack([m_[p][:,list(h)].mean(1) for h in parts]) for p in range(96)]).astype('f4')   # place, part, tile
M=Tp.shape[2];X=xy[::81][:M];ov=np.array([3,7,4,2])/16
def solve(Z,w0,Y,scale):      # rows of control values; ridge towards w0
    r=Y-Z@w0;return w0+np.linalg.solve(Z.T@Z+np.diag(np.full(len(w0),scale**2)),Z.T@r)
for name,L in {'ESN49':np.arange(49),'random47':np.arange(49,96),'random20':np.arange(60,80)}.items():
    t=Tp[L];n=len(L);v=np.ones(n)/n;Y=np.tensordot(v,t,1);yo=ov@Y;q=xy[P[L]]
    st=step(yo);print(f,name,'commonest single colour',round(100*np.bincount(st).max()/M,1),'%')
    for k,m in ((8,8),(8,16),(12,8),(12,16),(16,8),(16,16)):
        if k>=n:continue
        out={}
        for rep in range(8):
            rng=np.random.default_rng(rep);s=controls(X,m,rng);Zc=t[:,:,s].reshape(n,-1).T;Yc=Y[:,s].ravel()
            for how in ('geo','greedy'):
                if how=='geo':c,_=medoids(q,k,rng,4)
                else:           # start from the geographic choice, swap one place at a time while the control tiles fit better
                    c,_=medoids(q,k,rng,4);best=None
                    def val(c):
                        a=np.linalg.norm(q[:,None]-q[c][None],axis=2).argmin(1);w0=np.bincount(a,v,k);w=solve(Zc[:,c],w0,Yc,8*k*4)
                        G=Zc[:,c]@np.linalg.solve(Zc[:,c].T@Zc[:,c]+np.eye(k)*(32*k)**2,Zc[:,c].T);e=(Yc-Zc[:,c]@w)/(1-np.diag(G));return np.sqrt((e**2).mean())
                    best=val(c)
                    for sweep in range(2):
                        for i in range(k):
                            for o in rng.permutation([o for o in range(n) if o not in c])[:12]:
                                d=c.copy();d[i]=o;x=val(d)
                                if x<best:best=x;c=d
                a=np.linalg.norm(q[:,None]-q[c][None],axis=2).argmin(1);w0=np.bincount(a,v,k);w=solve(Zc[:,c],w0,Yc,32*k)
                E=np.tensordot(w,t[c],1);G=Zc[:,c]@np.linalg.solve(Zc[:,c].T@Zc[:,c]+np.eye(k)*(32*k)**2,Zc[:,c].T);loo=np.abs((Yc-Zc[:,c]@w)/(1-np.diag(G))).mean()
                er=np.abs(ov@E-yo);out.setdefault(how,[]).append((same(ov@E,yo),er.mean(),np.percentile(er,99),*(same(E[j],Y[j]) for j in range(4)),loo,np.abs(E-Y).mean(),w.min()))
        for how,R in out.items():
            R=np.array(R);print(f"  k={k:2d} m={m:2d} {how:6s} overall {R[:,0].mean():.1f}% (worst {R[:,0].min():.1f}) err {R[:,1].mean():.1f} p99 {R[:,2].mean():.0f} | morning/day/evening/late {' '.join('%.1f'%x for x in R[:,3:7].mean(0))} | said {R[:,7].mean():.1f} real {R[:,8].mean():.1f} ratio {np.min(R[:,8]/R[:,7]):.2f}-{np.max(R[:,8]/R[:,7]):.2f} | smallest weight {R[:,9].min():.3f}")
