# friday.py WORK : after border-stops/parts.c on Monday-Thursday (pa) and on Friday with Saturday behind it (pf). Does the usual average still hold on a Friday late afternoon?
import sys,warnings,numpy as np
warnings.filterwarnings('ignore');S=sys.argv[1];sys.path.insert(0,S+'/season');import lib;lib.D=S+'/tick/lin/';g=lambda n,t:lib.get('tiles.bin',n,t);ao=g('access_offsets','<i4');ast=g('access_stations','<i4');asc=g('access_seconds','<u2')
pop=np.fromfile(S+'/eof/pop.bin','<f4').astype(float);B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]);n=247160
rng=np.random.default_rng(2);has=np.flatnonzero((np.diff(ao)>0)&(pop>0));tar=np.sort(rng.choice(has,60000,replace=False,p=pop[has]/pop[has].sum()));ln=ao[tar+1]-ao[tar];AO=np.r_[0,np.cumsum(ln)[:-1]];ix=np.repeat(ao[tar],ln)+np.arange(ln.sum())-np.repeat(AO,ln);AS=ast[ix];AC=(asc[ix]/60).astype('f4')
def load(f,k):
    T=np.empty((40,len(tar)),'f4')
    for p in range(4):
        d=np.memmap(f'{f}_{p}','<f4','r').reshape(-1,n,8)
        for q in range(10): v=np.array(d[q][:,2*k]);v=np.where(v>=0,v,np.inf);T[4*q+p]=np.minimum.reduceat(v[AS]+AC,AO)
    return T
b=load('pa',0)
for lab,f,k in (('Mon-Thu 16-20','pa',3),('Friday all day','pf',0),('Friday 6-10','pf',1),('Friday 10-16','pf',2),('Friday 16-20','pf',3)):
    x=load(f,k)
    for lo,hi in ((0,60),(60,120),(120,240),(240,480)):
        z=(b>=lo)&(b<hi);e=np.where(np.isfinite(x),x-b,9999)[z];print(f'{lab} against the usual average, {lo}-{hi}: same shade {(np.digitize(x,B)==np.digitize(b,B))[z].mean():.3f}, minutes more: one in ten under {np.quantile(e,.1):.0f}, middle {np.median(e):.0f}, one in ten over {np.quantile(e,.9):.0f}')
