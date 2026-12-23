"""Trips whose ride times are running sums (each ride holds the time since the last timed stop, not since the last stop). running_sums.py <country ...>
A trip is reported if its rides together last at least 1.5 times and 10 minutes longer than usual, and taking differences brings them close to usual,
at least 3 of 10 rides last twice as long as usual, and half of the differences are within 45 s of it.
Usual = median ride of the other lines' trips on the same hop, where there are none 30 s + 2 min per km. FACTS = folder with <country>.tsv.gz (trip facts)."""
import sys,os,gzip,csv,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','planned-changes'));import gaps
for c in sys.argv[1:]:
    s,t,T,a,b,dep,arr,fl=gaps.load(c);h=t['trip_hops'].astype(np.int64);n=len(h);p=f"{os.environ['FACTS']}/{c}.tsv.gz"
    R=list(csv.reader(gzip.open(p,'rt'),delimiter='\t',quoting=csv.QUOTE_NONE)) if os.path.exists(p) else None
    C=[(r[R[0].index('operator')],r[R[0].index('line')]) for r in R[1:]] if R and len(R)==n+1 else [('?',str(i)) for i in range(n)]
    L=np.unique(['|'.join(x) for x in C],return_inverse=True)[1];r=(arr-dep).astype(float);la,lo=s['latitude_e7']/1e7,s['longitude_e7']/1e7
    km=np.hypot((la[a]-la[b])*111.2,(lo[a]-lo[b])*111.2*np.cos(np.radians(la[a])));q=np.unique(a.astype(np.int64)*len(la)+b,return_inverse=True)[1]
    # median per hop over lines (one value per line), leaving out the own line
    L=L[T];k=q*(L.max()+1)+L;o=np.lexsort((r,k));u,i,m=np.unique(k[o],return_index=True,return_counts=True);v=r[o][i+m//2];qq=u//(L.max()+1);f=np.r_[0,np.flatnonzero(np.diff(qq))+1,len(qq)]
    own=np.searchsorted(u,k);fs=np.r_[0,np.cumsum(h)];E=30+120*km;tot=np.add.reduceat(r,fs[:-1]);cand=np.flatnonzero((t['trip_mode']==0)&(h>=5)&(tot>=1.5*np.add.reduceat(E,fs[:-1]))&(tot-np.add.reduceat(E,fs[:-1])>=600))
    pos=dict(zip(qq[f[:-1]],zip(f[:-1],f[1:])));out={}
    for x in cand:
        w=slice(fs[x],fs[x+1]);e=E[w].copy()
        for j in range(w.start,w.stop):
            y0,y1=pos[q[j]];z=np.delete(v[y0:y1],own[j]-y0)
            if len(z):e[j-w.start]=np.median(z)
        R0=r[w];d=np.diff(R0,prepend=0);up=d>=0;d=np.where(up,d,R0);d[0]=min(d[0],e[0]) if R0[0]>5*max(e[0],60) else d[0]
        A,B=np.abs(R0-e).sum(),np.abs(d-e).sum()
        if R0.sum()>=1.5*e.sum() and R0.sum()-e.sum()>=600 and B<A/2 and up.mean()>.6 and (R0>=np.maximum(2*e,e+60)).mean()>=.3 and np.median(np.abs(d-e))<=45:out.setdefault(C[x],[]).append((R0.sum()/60,d.sum()/60,e.sum()/60))
    print(f'{c}: {len(cand)} slow bus trips, running sums in {sum(map(len,out.values()))}',flush=True)
    for z,y in sorted(out.items(),key=lambda z:-len(z[1]))[:25]:
        m=np.median(y,axis=0);print(f'   {z[0][:40]:40s} {z[1]:8s} {len(y):4d} trips: {m[0]:5.0f} min in our file, {m[1]:4.0f} as differences, {m[2]:4.0f} usual')
