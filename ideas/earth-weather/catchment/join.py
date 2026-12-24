# join.py PAGE FIRST SECOND OUT PREP : one network from two countries of the page (folder PAGE = docs/ of the launch state) with the trips that run through. PREP = folder with container.py
# writes net.con (two days alike), walks, N, net.npz (positions, calls, country, names, tiles with their stops)
import sys,json,numpy as np
from scipy.spatial import cKDTree
PAGE,A,B,OUT,PREP=sys.argv[1:6];sys.path.insert(0,PREP);from container import read_container
j=json.load(open(PAGE+'/countries.json'));rd=lambda f:read_container(PAGE+'/'+f)[1];c=[j['countries'][k] for k in(A,B)];link=[l for l in j['links'] if l['countries']==[A,B]][0]
P=[];nm=[];n=[]
for k in c: s=rd(k['stations']['file']['file']);P.append(np.c_[s['latitude_e7'],s['longitude_e7']]/1e7);o=s['name_offsets'];b=s['names_utf8'].tobytes();nm+=[b[o[i]:o[i+1]].decode() for i in range(len(o)-1)];n.append(len(P[-1]))
def hops(d,number,first):
    L=d['trip_hops'].astype(np.int64);st=np.r_[0,np.cumsum(L)[:-1]];r=d['hop_ride'].astype(np.int64).copy();w=d['hop_dwell'].astype(np.int64).copy();(r.__setitem__(d['long_ride_hop'],d['long_ride_seconds']),w.__setitem__(d['long_dwell_hop'],d['long_dwell_seconds'])) if 'long_ride_hop' in d else 0;w[st]=0
    m=np.cumsum(r+w);a=m-np.repeat((m-r-w)[st],L)+np.repeat(d['trip_start_time'].astype(np.int64),L);g=number(d['hop_arrival_station'].astype(np.int64));f=np.r_[0,g[:-1]];f[st]=number(d['trip_first_station'].astype(np.int64));f[d['mismatch_hop']]=number(d['mismatch_station'].astype(np.int64))
    return np.c_[np.repeat(np.arange(len(L)),L)+first,f,g,a-r,a,d['hop_flags']&3],len(L)
l=rd(link['days']['weekday']['file']);X=[];first=0
for i,k in enumerate(c):
    x,t=hops(rd(k['days']['weekday']['file']['file']),lambda s:s+(n[0] if i else 0),first);gone=l['replaced_first' if i==0 else 'replaced_second']+first;x=x[~np.isin(x[:,0],gone)];X.append(x);first+=t;print((A,B)[i],'stops',n[i],'trips',t,'replaced',len(gone))
x,t=hops(l,lambda s:np.where(s>=0,s,n[0]-1-s),first);X.append(x);first+=t;print('trips that run through',t);X=np.concatenate(X);Y=X.copy();Y[:,3:5]+=86400;Y[:,0]+=first;X=np.r_[X,Y];assert (X[:,4]>=X[:,3]).all();X[np.lexsort((X[:,4],X[:,3]))].astype('<i4').tofile(OUT+'/net.con')
ll=np.concatenate(P);N=len(ll);r=np.radians(ll);xyz=6371*np.c_[np.cos(r[:,0])*np.cos(r[:,1]),np.cos(r[:,0])*np.sin(r[:,1]),np.sin(r[:,0])];p=cKDTree(xyz).query_pairs(.3,output_type='ndarray');s=np.ceil(np.linalg.norm(xyz[p[:,0]]-xyz[p[:,1]],axis=1)*1.33/4.8*3600).astype(int)
q=rd(link['stations']['file']);same=np.c_[q['same_first'],np.where(q['same_second']<0,-1-q['same_second'],q['same_second'])+n[0],np.zeros(len(q['same_first']),int)];print('stations held by both',len(same),'at most km apart',np.linalg.norm(xyz[same[:,0]]-xyz[same[:,1]],axis=1).max().round(2))
z=np.r_[same,np.c_[p,s]];z=np.r_[z,z[:,[1,0,2]]];z=z[np.lexsort((z[:,2],z[:,1],z[:,0]))];z=z[np.r_[True,(z[1:,:2]!=z[:-1,:2]).any(1)]];z.astype('<i4').tofile(OUT+'/walks')
# tiles
la=[];lo=[];co=[];ln=[];st=[];sc=[];off=0
for i,k in enumerate(c):
    for part in k['tiles']['coarse']['parts']:
        d=rd(part['file']['file'])
        if i==0 and not la: print('fields of the tiles',{a:len(b) for a,b in d.items()})
        la.append(d['latitude_e7']/1e7);lo.append(d['longitude_e7']/1e7);co.append(np.full(len(la[-1]),i));ln.append(np.diff(d['access_offsets'].astype(np.int64)));st.append(d['access_stations'].astype(np.int64)+(n[0] if i else 0));sc.append(d['access_seconds'])
cnt=np.bincount(X[(X[:,5]&1)>0,1],minlength=N)/2
np.savez(OUT+'/net.npz',ll=ll,xyz=xyz,cnt=cnt,land=np.r_[np.zeros(n[0]),np.ones(n[1])].astype(int),names=np.array(nm),la=np.concatenate(la),lo=np.concatenate(lo),co=np.concatenate(co),ln=np.concatenate(ln),st=np.concatenate(st),sc=np.concatenate(sc));open(OUT+'/N','w').write(str(N));print('rides',len(X),'walks',len(z),'tiles',sum(map(len,la)))
