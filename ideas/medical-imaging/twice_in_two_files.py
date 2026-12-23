# twice_in_two_files.py BUILT-FOLDER KIND-OF-DAY: bus trips that stand in two companies' files: at least 30% of the shorter trip's rides (2 or more) between the same places (cells of 150 m), arriving within a minute.
# Misses copies that differ by more than a minute, and stops that lie on either side of a cell's edge.
import sys,os,gzip,numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from legs_by_day import read
from collections import Counter,defaultdict
b,k=sys.argv[1:3]; p=read(b+'/stations.bin',['latitude_e7','longitude_e7']); la,lo=p['latitude_e7']/1e7,p['longitude_e7']/1e7
d=read(f'{b}/service-day-{k}.bin',['trip_first_station','trip_start_time','trip_hops','hop_arrival_station','hop_ride','hop_dwell']); h=d['trip_hops'].astype(int); o=np.cumsum(h)-h; T=np.repeat(np.arange(len(h)),h); to=d['hop_arrival_station'].astype(int); fr=np.r_[0,to[:-1]]; fr[o]=d['trip_first_station']
r,w=d['hop_ride'].astype(np.int64),d['hop_dwell'].astype(np.int64); c=np.cumsum(r+w); arr=d['trip_start_time'].astype(np.int64)[T]+(c-w)-(c[o]-(r+w)[o])[T]
F=[l.rstrip('\n').split('\t') for l in gzip.open(f'{b}/trip-facts-{k}.tsv.gz','rt')][1:]; names=sorted({f[3] for f in F}); ix={n:i for i,n in enumerate(names)}; co=np.array([ix[f[3]] for f in F]); bus=np.array([f[4]=='3' or f[5][:1]=='7' for f in F])
Y,X_=np.round(la*111.2/.15).astype(np.int64),np.round(lo*111.2*.69/.15).astype(np.int64)      # cells of 150 m
m=bus[T]&(fr!=to); key=((Y[fr]*7919+X_[fr])*1000003+(Y[to]*7919+X_[to]))
# legs with both ends in the same cells, arrival within a minute, another company
i=np.flatnonzero(m); q=np.lexsort((arr[i],key[i])); i=i[q]; hits=defaultdict(set); 
for s in range(1,6):
    a,e=i[:-s],i[s:]; g=(key[a]==key[e])&(arr[e]-arr[a]<=60)&(co[T[a]]!=co[T[e]])
    for x,y in zip(T[a[g]].tolist(),T[e[g]].tolist()): hits[min(x,y),max(x,y)].add(len(hits[min(x,y),max(x,y)]))
P=defaultdict(lambda:[set(),set(),Counter()])
for (x,y),v in hits.items():
    if len(v)>=max(2,.3*min(h[x],h[y])):
        A,B=sorted((x,y),key=lambda t:names[co[t]]); z=P[names[co[A]],names[co[B]]]; z[0].add(A); z[1].add(B); z[2][F[A][1],F[B][1]]+=1
tot=Counter(f[3] for f in F); print(b.split('/')[-4:-1],k,'trips that stand twice in two companies:',sum(len(z[0]) for z in P.values()))
for n,z in sorted(P.items(),key=lambda t:-len(t[1][0]))[:16]: print('  ',n[0][:40],f'{len(z[0])}/{tot[n[0]]}','|',n[1][:40],f'{len(z[1])}/{tot[n[1]]}',z[2].most_common(4))
