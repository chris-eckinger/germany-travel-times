"""One mistyped time: a trip whose ride to a stop is much shorter than on all other trips, and the next ride longer by the same amount.
Compared with trips over the same three stops in a row with the same kind of vehicle."""
import sys,os,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","planned-changes"))
import gaps      # trials/planned-changes/gaps.py

for c in sys.argv[1:]:
    s,t,T,a,b,dep,arr,fl=gaps.load(c);la,lo=s['latitude_e7']/1e7,s['longitude_e7']/1e7;m=t['trip_mode'][T].astype(int)
    i=np.flatnonzero((T[1:]==T[:-1])&(a[1:]==b[:-1]));j=i+1
    N=len(la);key=(a[i]*N+b[i])*4+m[i];_,k1=np.unique(key,return_inverse=True);k=k1.astype(np.int64)*N+b[j];u,g,n=np.unique(k,return_inverse=True,return_counts=True)
    r1=(arr[i]-dep[i])/60;r2=(arr[j]-dep[j])/60;w=(dep[j]-arr[i])/60
    def med(x):
        o=np.lexsort((x,g));st=np.r_[0,np.cumsum(n)[:-1]];return x[o][st+(n-1)//2],x[o][st+(n-1)//10]
    m1,q1=med(r1);m2,q2=med(r2);mt,_=med(r1+w+r2)
    big=n[g]>=8;d1=r1-m1[g];d2=r2-m2[g];tot=r1+w+r2-mt[g]
    km=lambda x,y:np.hypot((la[x]-la[y])*111.2,(lo[x]-lo[y])*111.3*np.cos(np.radians(la[x])))
    k1_,k2_=km(a[i],b[i]),km(b[i],b[j])
    early=big&(d1<=-4)&(r1<=.5*q1[g])&(d2>=4)&(abs(d1+d2)<=2);late=big&(d2<=-4)&(r2<=.5*q2[g])&(d1>=4)&(abs(d1+d2)<=2)
    alone1=big&(d1<=-4)&(r1<=.5*q1[g])&~early
    print(f'{c}: triples {len(i)}, compared {big.mean():.0%}; middle stop too early {early.sum()}, too late {late.sum()}; short ride without a make-up {alone1.sum()}')
    o=s['name_offsets'];nu=s['names_utf8'].tobytes();nm=lambda x:nu[o[x]:o[x+1]].decode()
    q=np.flatnonzero(early|late);seen={}
    for x in q: seen.setdefault((int(g[x]),bool(early[x])),[]).append(x)
    for (gg,e),v in sorted(seen.items(),key=lambda z:-len(z[1]))[:6]:
        x=v[0];print(f"   {len(v)}x of {n[gg]} {'early' if e else 'late'} mode {m[i[x]]}: {nm(a[i[x]])} >{r1[x]:.0f} ({m1[gg]:.0f})> {nm(b[i[x]])} >{r2[x]:.0f} ({m2[gg]:.0f})> {nm(b[j[x]])}; {k1_[x]:.1f}+{k2_[x]:.1f} km")
    v=np.where(k1_>0,k1_/np.maximum(r1+1,.5)*60,0);q=np.flatnonzero(alone1&(d1<=-5)&(v>70));un={}
    for x in q[np.argsort(d1[q])]: un.setdefault((int(a[i[x]]),int(b[i[x]])),[]).append(x)
    print('   gains, 5 minutes or more and over 70 km/h as the crow flies with a minute added:',len(q),'trips,',len(un),'places')
    for (p,z),l in list(un.items())[:6]: x=l[0];print(f"      {len(l)}x of {n[g[x]]} mode {m[i[x]]}: {nm(p)} >{r1[x]:.0f} ({m1[g[x]]:.0f}, fastest tenth {q1[g[x]]:.0f})> {nm(z)}, {k1_[x]:.1f} km, {v[x]:.0f} km/h; next leg {r2[x]:.0f} ({m2[g[x]]:.0f})")
