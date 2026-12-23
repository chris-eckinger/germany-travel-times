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
for d in '01':
    a=np.fromfile(f'{S}/out/tom{d}.24','<u2').reshape(10,-1,24).astype(int);H=np.zeros(24);H[6:10]=.1;H[16:20]=.1;H[10:16]=.2/6
    for T in (12,8,6,4):
        b=np.fromfile(f'{S}/out/tom{d}.{T}','<u2').reshape(10,-1,24).astype(int);x=a[:,:,6:20];y=b[:,:,6:20]
        print('dir',d,'until',T,'h: hours 6-19 different',f'{100*np.mean(x!=y):.3f}%, faster {np.mean(y<x)*100:.4f}%; overall other colour {100*np.mean(step(a@H)!=step(b@H)):.3f}% (worst place {100*np.mean(step(a@H)!=step(b@H),axis=1).max():.2f}%); all 24 hours different {100*np.mean(a!=b):.2f}%')
