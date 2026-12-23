# evaluate.py FOLDER budget|hours|store     (FOLDER/out as written by run.c; see README part of ideas/astro-physics.md)
import numpy as np,sys,itertools
S=sys.argv[1]+'/out/';what=sys.argv[2]
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);step=lambda v:np.searchsorted(B,v,'left')
DAY=np.zeros(24);DAY[6:22]=1/16
def load(f): return np.fromfile(S+f,'<u2').reshape(-1,19989,24)
def off(a,b):
    d=np.abs(step(a).astype(int)-step(b));return f'other colour {100*np.mean(d>0):5.2f}%  two or more {100*np.mean(d>1):.3f}%  middle {np.median(np.abs(a-b)):.1f} mean {np.abs(a-b).mean():.1f} 99% {np.percentile(np.abs(a-b),99):.0f} min'
def groups(n,k,m=12,seed=3): r=np.random.default_rng(seed);return [r.choice(n,k,replace=False) for _ in range(m)]
if what=='budget':
    r=load('th1_0')@DAY
    for v in ['WALK=90','WALK=110','CHANGE=60','CHANGE=-60']:
        x=load('sys_'+v)@DAY;print(v,'| one place',off(r,x),'| 16 places',off(r.mean(0),x.mean(0)),'| signed',round((x-r).mean(),2))
    for d in '10':
        r=load(f'th{d}_0')@DAY
        for t in (5,10,20,41): x=load(f'th{d}_{t}')@DAY;print('theta',t,'dir',d,off(r,x))
if what=='hours':
    for d in '10':
        m=np.concatenate([load(f'ref{d}e'),load(f'ref{d}r')]).astype('f4');tr=m[:,::2];te=m[:,1::2];n=len(m)
        # best k hours and weights: fitted on the even tiles and random tiles as places, tested on the odd tiles and the ESN places
        X=np.minimum(tr[47:],1440).reshape(-1,24)[::23];y=X@DAY
        for k in (1,2,3,4):
            best=min(((lambda c:(lambda w:(np.abs(X[:,c]@w-y).mean(),c,w))(np.linalg.lstsq(X[:,c],y,rcond=None)[0]))(list(c)) for c in itertools.combinations(range(5,23),k)),key=lambda q:q[0])
            _,c,w=best;e=te[:47];t=e@DAY;x=e[:,:,c]@w;eq=e[:,:,c].mean(2)
            print('dir',d,k,'hours',c,np.round(w,2),'| one place',off(t,x),'| equal weights',f'{100*np.mean(step(t)!=step(eq)):.1f}%')
            for g in (3,8,47):
                G=groups(47,g,1 if g==47 else 12);print('     list of',g,' '.join([off(np.concatenate([t[i].mean(0) for i in G]),np.concatenate([x[i].mean(0) for i in G]))]))
        c=[6,9,12,15,18,21];print('dir',d,'every third hour',off(te[:47]@DAY,te[:47][:,:,c].mean(2)))
if what=='store':
    rng=np.random.default_rng(1);root=np.sqrt
    for d in '10':
        t=(np.concatenate([load(f'ref{d}e'),load(f'ref{d}r')])@DAY)
        for bits in (8,6,5,4,3):
            q=root(1440)/(2**bits-1)
            dither=rng.random((t.shape[1]))[None,:]*0+rng.random(t.shape)
            plain=np.round(root(t)/q)*q; sub=(np.floor(root(t)/q+dither)-dither+.5)*q
            # a reader needs the mean of the square: E[(r+e)^2]=r^2+q^2/12
            P=plain**2;D=sub**2-q*q/12
            print('dir',d,bits,'bits | one place: plain',f'{100*np.mean(step(t)!=step(P)):.1f}%',end='')
            for g in (3,8,47,96):
                G=groups(96,g,12) if g<96 else [np.arange(96)]
                A=np.concatenate([t[i].mean(0) for i in G]);print(f' | {g}: plain {100*np.mean(step(A)!=step(np.concatenate([P[i].mean(0) for i in G]))):.1f}% dither {100*np.mean(step(A)!=step(np.concatenate([D[i].mean(0) for i in G]))):.1f}%',end='')
            print()
