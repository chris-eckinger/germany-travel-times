"""German stops whose best-served stop within 600 m keeps at most half its hours of service: D=CELLS python3 near.py FOLDER (after editions.py extract; CELLS as in point 2)"""
import sys,os
from editions import *
F=sys.argv[1]; D=os.environ["D"]+"/"
def trips(e,k='weekday'):
    h,s=read_container(f'{F}/{e}/germany.stations.bin'); H,d=read_container(f'{F}/{e}/germany.{k}.bin'); off,raw=s['name_offsets'],s['names_utf8'].tobytes(); name=lambda i:raw[off[i]:off[i+1]].decode()
    n=d['trip_hops'].astype(int); at=np.r_[0,np.cumsum(n)]; return d,at,name,s
def hours(x):   # per name: total calls, hours of the day with a call, calls without very long trips (on-demand lists)
    d,at,name,s=x; q=d['hop_arrival_station']; ln=np.diff(at); long_=np.repeat(ln>=45,ln)
    ride,dw=d['hop_ride'].astype(np.int64),d['hop_dwell'].astype(np.int64); e=np.cumsum(ride+dw); t=e-np.repeat((e-ride-dw)[at[:-1]],ln)+np.repeat(d['trip_start_time'].astype(np.int64),ln)
    ok=(d['hop_flags']&2)>0; N=len(s['latitude_e7']); key=np.unique((q[ok].astype(np.int64)*100000+t[ok]//60)*2+long_[ok]); st=key//200000; L=key%2; mn=key//2%100000
    tot=np.bincount(st[L==0],minlength=N); lon=np.bincount(st[L==1],minlength=N); hh=np.unique(st*100+np.minimum(mn//60,30)); hrs=np.bincount(hh//100,minlength=N); return tot,lon,hrs
P=np.fromfile(D+'colpop.i32','<i4').clip(0); LA=np.fromfile(D+'collat.i32','<i4')/1e7; LO=np.fromfile(D+'collon.i32','<i4')/1e7
T={(e,k):trips(e,k) for e in ('old','new') for k in ('weekday','saturday')}
for k in ('weekday','saturday'):
    o,n=T['old',k],T['new',k]; (a,al,ah),(b,bl,bh)=hours(o),hours(n)
    xa,ya=o[3]['latitude_e7']/1e7,o[3]['longitude_e7']/1e7; xb,yb=n[3]['latitude_e7']/1e7,n[3]['longitude_e7']/1e7
    A,B=a+al,b+bl; cell=lambda x,y:(np.floor(x*111.2/.6).astype(np.int64),np.floor(y*70/.6).astype(np.int64)); from collections import defaultdict
    def buckets(x,y,w):
        c=defaultdict(list); i,j=cell(x,y); [c[u,v].append(q) for q,(u,v) in enumerate(zip(i.tolist(),j.tolist())) if w[q]>0]; return c
    ca,cb=buckets(xa,ya,A),buckets(xb,yb,B); out=[]
    i,j=cell(xa,ya)
    for s in np.flatnonzero(A>=20).tolist():
        def best(c,x,y,h): 
            q=[r for u in (-1,0,1) for v in (-1,0,1) for r in c.get((i[s]+u,j[s]+v),())]; q=[r for r in q if np.hypot((x[r]-xa[s])*111.2,(y[r]-ya[s])*70)<.6]; return max((h[r] for r in q),default=0)
        u,v=best(ca,xa,ya,ah),best(cb,xb,yb,bh); mu,mv=best(ca,xa,ya,A),best(cb,xb,yb,B)
        if u>=8 and v<=.5*u: out.append((s,u,v,mu,mv,al[s]>a[s]))
    print('=====',k,'stops whose best-served stop within 600 m has at most half the hours left:',len(out),'of them mainly on-demand lists',sum(r[5] for r in out))
    for dem in (False,True):
        S=[r for r in out if r[5]==dem]; print('--','on-demand lists' if dem else 'ordinary lines',len(S)); left=set(range(len(S))); la=np.array([xa[r[0]] for r in S]); lo=np.array([ya[r[0]] for r in S]); shown=0
        while left and shown<(16 if not dem else 9):
            l=sorted(left); d=np.hypot((la[l][:,None]-la[l][None])*111.2,(lo[l][:,None]-lo[l][None])*70)<7; w=np.array([S[q][3]-S[q][4] for q in l]).clip(0); z=(d*w).sum(1).argmax(); m=[l[q] for q in np.flatnonzero(d[z])]; left-=set(m); shown+=1; m.sort(key=lambda q:S[q][4]-S[q][3])
            pop=P[np.min(np.hypot((LA[:,None]-la[m][None])*111.2,(LO[:,None]-lo[m][None])*70),1)<.8].sum()
            print(f'{len(m):4d} stops {la[l[z]]:.2f} {lo[l[z]]:.2f}, about {pop} residents within 0.8 km |','; '.join(f"{o[2](S[q][0])}: {S[q][3]} calls/{S[q][1]} h -> {S[q][4]}/{S[q][2]}" for q in m[:3]))
