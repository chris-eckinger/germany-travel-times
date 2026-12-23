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
b=open(S+'/in/tiles.bin','rb').read();n=struct.unpack_from('<I',b,12)[0];o={}
for e in range(n):
    at=64+40*e;nm=b[at:at+24].rstrip(b'\0').decode();c,off=struct.unpack_from('<II',b,at+28);o[nm]=np.frombuffer(b,{'access_seconds':'<u2'}.get(nm,'<i4'),c,off)
T=np.array(list(map(int,open(S+'/st2.txt').read().split())));N=len(T);r=sum(np.fromfile(f'{S}/out/k{i}','<f4') for i in range(3));y=r[:N];ns=(len(r)-N)//2;s1,s2=r[N:N+ns],r[N+ns:]
def est(s):
    v=np.full(N,1440.);w=np.full(N,-1)
    for i,t in enumerate(T):
        k=slice(o['access_offsets'][t],o['access_offsets'][t+1]);st=o['access_stations'][k]
        if len(st):z=s[st]+o['access_seconds'][k]/60;j=z.argmin();v[i]=z[j];w[i]=st[j]
    return v,w
same=lambda e:f'{100*np.mean(step(e)==step(y)):.2f}% err {np.abs(e-y).mean():.2f} p99 {np.percentile(np.abs(e-y),99):.1f}'
q=xy[T]
for nm,s in (('station sums of all 49',s1),('station sums of 12 chosen places',s2)):
    v,w=est(s);print(nm,'as is:',same(v),' bias',round((y-v).mean(),2))
    print('   one common shift taken from 16 exact tiles:',same(v+np.median((y-v)[np.random.default_rng(0).choice(N,16,replace=False)])))
    for every in (16,64):
        kn=np.arange(0,N,every);err=(y-v)[kn]
        lin=v+np.interp(np.arange(N),kn,err)
        D=np.concatenate([((q[i:i+1000,None]-q[kn][None])**2).sum(2) for i in range(0,N,1000)]);near=np.argsort(D,1)[:,:6];d=np.sqrt(np.take_along_axis(D,near,1))+.15
        idw=v+(err[near]/d).sum(1)/(1/d).sum(1)
        same_st=(w[kn][near]==w[:,None]);g=(1/d)*np.where(same_st,8,1);flow=v+(err[near]*g).sum(1)/g.sum(1)
        un=np.ones(N,bool);un[kn]=False;yy=y
        f=lambda e:f'{100*np.mean(step(e[un])==step(yy[un])):.2f}% err {np.abs(e-yy)[un].mean():.2f}'
        print(f'   exact every {every}th: along the list {f(lin)} | 6 nearest {f(idw)} | same best station counts 8 times {f(flow)}')
