"""How many removed trips does holes.py find? 400 weekday trips (every 7th by chance among those that Friday has to the minute) are taken out."""
import sys,os,numpy as np
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","planned-changes")]
import holes
r=np.random.default_rng(1)
for c in sys.argv[1:]:
    A=holes.hops(c,'weekday');F=holes.hops(c,'friday');T,key,dep,m=A[1],A[2],A[3],A[6];t2=F[1];x2=F[2]*4000+F[3];both=np.isin(key*4000+dep,x2);n=np.bincount(T);full=np.flatnonzero((np.bincount(T,both,minlength=len(n))==n)&(n>=5))
    mo=m[np.searchsorted(T,np.arange(len(n)))]
    for name,cand in (('bus and tram',full[mo[full]==0]),('trains',full[mo[full]>=1])):
        if len(cand)<100: continue
        out=r.choice(cand,min(400,len(cand)//20),replace=False);keep=~np.isin(T,out);K,M,h,_=holes.holes(key[keep],dep[keep]);z=np.unique(np.concatenate([K*4000+M+d for d in(-1,0,1)]))
        w=np.isin(x2,z);cnt=np.bincount(t2);hit=np.bincount(t2,w,minlength=len(cnt));alarm=np.flatnonzero((hit>=3)&(hit>=.8*cnt))
        # a removed trip counts as found if an alarm trip contains 80% of its rides
        al=np.isin(t2,alarm);q=np.isin(key*4000+dep,x2[al]);f=np.bincount(T,q,minlength=len(n))[out]>=.8*n[out]
        any_=np.bincount(T,np.isin(key*4000+dep,z),minlength=len(n))[out]>=3
        print(f'{c}, {name}: {len(out)} removed, {f.sum()} found as whole trips, {any_.sum()} leave at least three holes; alarms {len(alarm)}')
