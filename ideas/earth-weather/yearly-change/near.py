# near.py FOLDER KIND LAT LON KM : trips touching the surroundings that are not the same in both editions, call by call
import sys,numpy as np,collections
from container import read_container
F,K=sys.argv[1:3];la,lo,km=map(float,sys.argv[3:6]);R={}
for e in('live','new'):
    h,s=read_container(f'{F}/{e}/stations.bin');o=s['name_offsets'];b=s['names_utf8'].tobytes();n=lambda i:b[o[i]:o[i+1]].decode();y,x=s['latitude_e7']/1e7,s['longitude_e7']/1e7;w=np.hypot((y-la)*110.57,(x-lo)*111.32*np.cos(np.radians(la)))<km
    h,d=read_container(f'{F}/{e}/{K}.bin');L=d['trip_hops'].astype(np.int64);st=np.r_[0,np.cumsum(L)[:-1]];g=d['hop_arrival_station'].astype(np.int64);r=d['hop_ride'].astype(np.int64).copy();dw=d['hop_dwell'].astype(np.int64).copy();r[d['long_ride_hop']]=d['long_ride_seconds'];dw[d['long_dwell_hop']]=d['long_dwell_seconds'];dw[st]=0;f=np.r_[0,g[:-1]];f[st]=d['trip_first_station'];f[d['mismatch_hop']]=d['mismatch_station'];fl=d['hop_flags'];tr=np.repeat(np.arange(len(L)),L)
    T={}
    for t in np.unique(tr[w[g]|w[f]]):
        q=slice(st[t],st[t]+L[t]);dep=int(d['trip_start_time'][t]);m=dep+np.cumsum(r[q]+dw[q]);arr=m;de=arr-r[q];T.setdefault(tuple((int(a),int(p),int(c),int(z),int(k)&3) for a,p,c,z,k in zip(f[q],de,g[q],arr,fl[q])),0);T[tuple((int(a),int(p),int(c),int(z),int(k)&3) for a,p,c,z,k in zip(f[q],de,g[q],arr,fl[q]))]+=1
    R[e]=(T,n)
A,B=R['live'][0],R['new'][0];n=R['new'][1];c=lambda t:f'{t//3600:02d}:{t%3600//60:02d}';go=[k for k in A if A[k]>B.get(k,0)];ne=[k for k in B if B[k]>A.get(k,0)];print('trips',sum(A.values()),sum(B.values()),'gone',len(go),'new',len(ne));used=set()
G=collections.OrderedDict()
for k in go:
    ca={(x[0],x[1]) for x in k}|{(x[2],x[3]) for x in k};best=max(range(len(ne)),key=lambda i:len(ca&({(x[0],x[1]) for x in ne[i]}|{(x[2],x[3]) for x in ne[i]})),default=None)
    sa=[k[0][0]]+[x[2] for x in k]
    if best is None: G.setdefault(('no counterpart',sa[0],sa[-1]),[]).append((k,None));continue
    q=ne[best];sb=[q[0][0]]+[x[2] for x in q];lost=[x for x in sa if x not in sb]+[];add=[x for x in sb if x not in sa];sh=len(ca&({(x[0],x[1]) for x in q}|{(x[2],x[3]) for x in q}));fl=sum(a[4]!=b[4] for a,b in zip(k,q)) if sa==sb else -1
    G.setdefault((sa[0],sa[-1],tuple(lost[:6]),tuple(add[:6]),len(lost),len(add),fl,sh>0),[]).append((k,q))
for key,v in sorted(G.items(),key=lambda z:-len(z[1]))[:9]:
    k,q=v[0]
    if key[0]=='no counterpart': print(len(v),'x GONE',n(key[1]),'->',n(key[2]),[c(x[0][0][1]) for x in v][:8]);continue
    print(len(v),'x',n(key[0]),'->',n(key[1]),'| stops lost',key[4],[n(x) for x in key[2]],'added',key[5],[n(x) for x in key[3]],'flags changed',key[6],'shares times' if key[7] else 'NO shared times',[c(x[0][0][1])+'>'+c(x[1][0][1]) for x in v][:5])
