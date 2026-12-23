# best.py FOLDER best|control : how firmly the best meeting place is known; do finished places of a list correct the estimate for the others
import numpy as np,sys,struct,itertools
S=sys.argv[1]+'/';D=np.zeros(24);D[6:22]=1/16;L=lambda f:np.fromfile(S+'out/'+f,'<u2').reshape(-1,19989,24).astype('f4')
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);step=lambda v:np.searchsorted(B,v,'left')
if sys.argv[2]=='best':
    b=open(S+'in/tiles.bin','rb').read();n=struct.unpack_from('<I',b,12)[0];o={}
    for e in range(n):
        a=64+40*e;nm=b[a:a+24].rstrip(b'\0').decode();c,f=struct.unpack_from('<II',b,a+28)
        if 'e7' in nm:o[nm]=np.frombuffer(b,'<i4',c,f)[::81]/1e7
    la,lo=o['latitude_e7'],o['longitude_e7'];km=lambda p,q:np.hypot((la[p]-la[q])*110.6,(lo[p]-lo[q])*111.3*.63)
    H=L('th1_0');base=H@D;V={'walking 10% faster':L('sys_WALK=90')@D,'walking 10% slower':L('sys_WALK=110')@D,'changes 1 min shorter':L('sys_CHANGE=-60')@D,'changes 1 min longer':L('sys_CHANGE=60')@D,'4 weighted hours':H[:,:,[7,14,17,20]]@np.array([.46,.21,.16,.18],'f4')}
    rng=np.random.default_rng(1)
    for g in (2,4,8):
        sets=[rng.choice(16,g,replace=False) for _ in range(200)];t=[]
        for name,x in V.items():
            r=[]
            for i in sets:
                m,y=base[i].mean(0),x[i].mean(0);p,q=m.argmin(),y.argmin();r.append((p==q,m[q]-m[p],km(p,q),q in np.argsort(m)[:10]))
            r=np.array(r,float);print(f'list of {g}, {name}: same best tile {100*r[:,0].mean():.0f}%, the other one is {np.median(r[:,1]):.1f} min worse in the middle, {np.percentile(r[:,1],95):.1f} at most in 95% of the lists; {np.median(r[:,2]):.0f} km away in the middle, more than 50 km in {100*(r[:,2]>50).mean():.0f}%; among the ten best {100*r[:,3].mean():.0f}%')
        for w in (2,5,10):
            c=[];far=[]
            for i in sets:
                m=base[i].mean(0);k=np.where(m<=m.min()+w)[0];c.append(len(k));far.append(km(m.argmin(),k).max())
            print(f'  list of {g}: tiles of the sample within {w} min of the best: middle {np.median(c):.0f} (of 19,989), the farthest of them {np.median(far):.0f} km away')
else:
    # needs live0.npy and live1.npy: the maps from stored anchors (anchors.py with SAVE=1), the same places as ref0/ref1
    for d in '10':
        X=np.concatenate([L(f'ref{d}e'),L(f'ref{d}r')])@D;C=np.load(S+f'live{d}.npy')
        for name,pool in (('ESN places',np.arange(47)),('random points',np.arange(47,96))):
            for g,n in ((8,2),(8,4),(47,4),(47,8),(47,16)):
                bad=[[] for _ in range(5)];rng=np.random.default_rng(3)
                for _ in range(20):
                    i=rng.choice(pool,g,replace=False);e,r=i[:n],i[n:];t=step(X[i].mean(0));fin=X[e].sum(0);err=(X[e]-C[e]).mean(0);out=np.setdiff1d(pool,i);out=out if len(out) else pool;fixed=np.median((X[out]-C[out]).mean(0))   # fixed: a shift known beforehand, from places outside the list. Only meaningful for lists of 8: for 47 ESN places none are left outside (it uses the list itself), for 47 random points only two
                    for k,v in enumerate((X[e].mean(0),(fin+C[r].sum(0))/g,(fin+C[r].sum(0)+len(r)*err)/g,(fin+C[r].sum(0)+len(r)*np.median(err))/g,(fin+C[r].sum(0)+len(r)*fixed)/g)):bad[k].append(np.mean(step(v)!=t))
                print(f'direction {d}, {name}, {n} of {g} finished: right colour, only the finished {100-100*np.mean(bad[0]):.1f}%, + stored maps {100-100*np.mean(bad[1]):.1f}%, + corrected per tile {100-100*np.mean(bad[2]):.1f}%, + corrected by one number {100-100*np.mean(bad[3]):.1f}%, + a fixed shift known beforehand {100-100*np.mean(bad[4]):.1f}%')
