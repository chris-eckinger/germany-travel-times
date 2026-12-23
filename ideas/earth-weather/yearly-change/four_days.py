import sys,numpy as np
from container import read_container
from collections import defaultdict
F=sys.argv[1];K=('weekday','friday','saturday','sunday');m=np.load(F+'/m.npz');ll,c,nA,nm=m['ll'],m['cnt'],int(m['nA']),m['names'];N=len(ll)
W=np.fromfile(F+'/walks',np.int32).reshape(-1,3);tw=np.full(nA,-1);z=W[(W[:,2]==0)&(W[:,0]<nA)&(W[:,1]>=nA)];ok=nm[z[:,0]]==nm[z[:,1]];tw[z[ok,0]]=z[ok,1]
for q,k in enumerate(K):
    A,B=[np.fromfile(f'{F}/{e}_{k}.out','<f4').reshape(-1,N)[:,:nA] for e in('live','new')];lo=np.minimum(A,B);u=(lo>30)&(lo<480);d=np.where(u,B-A,np.nan);x=np.zeros(nA);f=u.sum(0)>=5;x[f]=np.nanmedian(d[:,f],0);x=np.nan_to_num(x);use=c[q,:nA]>=3
    print('==',k,'stops',use.sum(),'worse >=10:',(use&(x>=10)).sum(),'better >=10:',(use&(x<=-10)).sum(),'any change:',(use&(abs(x)>=1)).sum())
    for s,t in((1,'worse'),(-1,'better')):
        i=np.where(use&(x*s>=10))[0]
        if not len(i): continue
        g=np.round(ll[i]/[.18,.28]).astype(int);U,v=np.unique(g,axis=0,return_inverse=True);v=v.ravel();n=np.bincount(v)
        for r in np.argsort(-n)[:14]:
            y=i[v==r];w=y[np.argmax(c[q,y])];print('  ',t,n[r],'stops around',nm[w],ll[w].round(2),f'{x[y].min():.0f}..{x[y].max():.0f} min, calls',int(c[q,w]),'->',int(c[4+q,tw[w]]) if tw[w]>=0 else 'renamed')
# speed of every trip; key: names of first and last stop, start time, number of stops
def trips(e,k):
    s=read_container(f'{F}/{e}/stations.bin')[1];y,xx=s['latitude_e7']/1e7,s['longitude_e7']/1e7;o=0 if e=='live' else nA;d=read_container(f'{F}/{e}/{k}.bin')[1];L=d['trip_hops'].astype(np.int64);st=np.r_[0,np.cumsum(L)[:-1]];r=d['hop_ride'].astype(np.int64).copy();w=d['hop_dwell'].astype(np.int64).copy();r[d['long_ride_hop']]=d['long_ride_seconds'];w[d['long_dwell_hop']]=d['long_dwell_seconds'];w[st]=0
    g=d['hop_arrival_station'].astype(np.int64);f=np.r_[0,g[:-1]];f[st]=d['trip_first_station'];km=np.hypot((y[g]-y[f])*110.57,(xx[g]-xx[f])*111.32*np.cos(np.radians(y[f])));T=np.add.reduceat(r+w,st)/3600;M=np.add.reduceat(km,st);return L,M,T,[nm[o+a] for a in d['trip_first_station']],[nm[o+a] for a in g[st+L-1]],d['trip_start_time'],d['trip_mode']
for k in K:
    a,b=trips('live',k),trips('new',k);D={}
    for i in range(len(a[0])): q=(a[3][i],a[4][i],int(a[5][i]),int(a[0][i]));D[q]=min(a[2][i],D.get(q,9e9))
    v=b[1]/np.maximum(b[2],1/60);bad=np.where((b[6]==0)&(b[1]>8)&(b[0]>=8)&(v>50))[0];P=defaultdict(list);old=0
    for i in bad:
        t=D.get((b[3][i],b[4][i],int(b[5][i]),int(b[0][i])))
        if t is not None and t<=b[2][i]*1.1: old+=1;continue
        P[b[3][i],b[4][i],int(b[0][i])].append((v[i],b[2][i]*60,b[1][i],None if t is None else round(t*60)))
    n=np.array([len(p) for p in P.values()]).sum();print('== fast bus trips (>50 km/h straight, 8+ hops)',k,'new or faster than live:',n,'| as in live:',old)
    for key,p in sorted(P.items(),key=lambda e:-max(e[1])[0]*len(e[1])**.3)[:12]: print('  ',key,len(p),'x',f'{p[0][0]:.0f} km/h, {p[0][2]:.0f} km in {p[0][1]:.0f} min, live',p[0][3])
