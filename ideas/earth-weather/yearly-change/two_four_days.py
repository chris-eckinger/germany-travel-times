# two.py FOLDER : live and new edition of one country as one station set (live stops first), for csa
import sys,numpy as np
from container import read_container
from scipy.spatial import cKDTree
F=sys.argv[1];P=[];nm=[];cnt=[];off=0
for e in('live','new'):
    h,s=read_container(f'{F}/{e}/stations.bin');P.append(np.c_[s['latitude_e7'],s['longitude_e7']]/1e7);o=s['name_offsets'];b=s['names_utf8'].tobytes();nm.append([b[o[i]:o[i+1]].decode() for i in range(len(o)-1)])
nA,nB=map(len,P);ll=np.r_[P[0],P[1]];N=nA+nB
for e,off in(('live',0),('new',nA)):
    for k in('weekday','friday','saturday','sunday'):
        h,d=read_container(f'{F}/{e}/{k}.bin');L=d['trip_hops'].astype(np.int64);st=np.r_[0,np.cumsum(L)[:-1]];r=d['hop_ride'].astype(np.int64).copy();w=d['hop_dwell'].astype(np.int64).copy();r[d['long_ride_hop']]=d['long_ride_seconds'];w[d['long_dwell_hop']]=d['long_dwell_seconds'];w[st]=0
        m=np.cumsum(r+w);a=m-np.repeat((m-r-w)[st],L)+np.repeat(d['trip_start_time'].astype(np.int64),L);g=d['hop_arrival_station'].astype(np.int64);f=np.r_[0,g[:-1]];f[st]=d['trip_first_station'];f[d['mismatch_hop']]=d['mismatch_station'];fl=d['hop_flags']
        x=np.c_[np.repeat(np.arange(len(L)),L),f+off,g+off,a-r,a,fl&3].astype(np.int32);x[np.lexsort((x[:,4],x[:,3]))].tofile(f'{F}/{e}_{k}.con')
        c=np.bincount(g[(fl&2)>0]+off,minlength=N)+np.bincount(f[(fl&1)>0]+off,minlength=N);cnt.append(c/2)
cnt=np.array(cnt);xy=np.c_[ll[:,0]*110.57,ll[:,1]*111.32*np.cos(np.radians(ll[:,0]))];t=cKDTree(xy);p=t.query_pairs(.3,output_type='ndarray');s=np.ceil(np.hypot(*(xy[p[:,0]]-xy[p[:,1]]).T)*1.33/4.8*3600).astype(int)
W={}
z=[np.c_[p,s]]
# the same stop in both editions: same name within 2 km, or the same number at the same point -> no walk
same=[];D={}
for j,n in enumerate(nm[1]): D.setdefault(n,[]).append(j)
for i,n in enumerate(nm[0]):
    c=D.get(n)
    if c:
        c=np.array(c);d=np.hypot(*(xy[nA+c]-xy[i]).T);q=d.argmin()
        if d[q]<2: same.append((i,nA+c[q],0))
z.append(np.array(same).reshape(-1,3));z=np.concatenate(z);z=np.r_[z,z[:,[1,0,2]]];o=np.lexsort((z[:,2],z[:,1],z[:,0]));z=z[o];keep=np.r_[True,(z[1:,:2]!=z[:-1,:2]).any(1)];z=z[keep];z.astype(np.int32).tofile(F+'/walks')
q=np.sqrt(cnt[0]);q[nA:]=0;r=np.random.default_rng(5);r.choice(N,60,replace=False,p=q/q.sum()).astype(np.int32).tofile(F+'/orig')
np.savez(F+'/m.npz',ll=ll,cnt=cnt,nA=nA,names=np.array(nm[0]+nm[1]));print(N,file=open(F+'/N','w'))
mv=np.array([np.hypot(*(xy[i]-xy[j])) for i,j,_ in same]);print(F.split('/')[-1],'stops',nA,nB,'same name',len(same),'moved >300 m',(mv>.3).sum(),'walks',len(z),'calls',cnt.sum(1).astype(int),flush=True)
