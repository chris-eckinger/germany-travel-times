import os
import sys,glob,os,numpy as np,pickle
from scipy.spatial import cKDTree
W=os.environ['WORK']+'/';sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','prep'))
from container import read_container
late={'great-britain':3600,'ireland':3600,'iceland':3600,'finland':-3600,'estonia':-3600,'latvia':-3600,'lithuania':-3600,'cyprus':-3600}
C=sorted({os.path.basename(f).split('-stations')[0] for f in glob.glob(W+'eu/d/*stations*')}-{'cyprus','iceland'}|{'germany'});C=[c for c in C if c!='germany-stations'];print(C)
la=[];lo=[];home=[];cc=[];O=[];ns=nt=0
for k,c in enumerate(C):
    pat=f'germany-{{}}.*' if c=='germany' else c+'-{}.*'
    _,s=read_container(glob.glob(W+'eu/d/'+pat.format('stations'))[0]);h,t=read_container(glob.glob(W+'eu/d/'+pat.format('weekday'))[0])
    n=len(s['latitude_e7']);la.append(s['latitude_e7']/1e7);lo.append(s['longitude_e7']/1e7);home.append(s['at_home'].astype(bool) if 'at_home' in s else np.ones(n,bool));cc.append(np.full(n,k))
    H=t['trip_hops'].astype(np.int64);f=np.r_[0,np.cumsum(H)[:-1]];T=np.repeat(np.arange(len(H)),H);ride=t['hop_ride'].astype(np.int64).copy();dw=t['hop_dwell'].astype(np.int64).copy()
    ride[t['long_ride_hop']]=t['long_ride_seconds'];dw[t['long_dwell_hop']]=t['long_dwell_seconds'];b=t['hop_arrival_station'].astype(np.int64);a=np.r_[0,b[:-1]];a[f]=t['trip_first_station'];a[t['mismatch_hop']]=t['mismatch_station']
    S=np.cumsum(ride+dw);base=np.r_[0,S][f];arr=t['trip_start_time'][T]+S-base[T];dep=arr-ride;z=late.get(c,0);w=(dep+z>5*3600)&(dep+z<26*3600)
    O.append(np.stack([(dep+z)[w],(arr+z)[w],a[w]+ns,b[w]+ns,T[w]+nt,t['hop_flags'][w].astype(np.int64)],1).astype(np.int32));ns+=n;nt+=len(H);print(c,n,home[-1].sum(),len(O[-1]),flush=True)
la=np.concatenate(la);lo=np.concatenate(lo);home=np.concatenate(home);cc=np.concatenate(cc);O=np.concatenate(O)
O=O[np.lexsort((O[:,4],O[:,1],O[:,0]))];O.tofile(W+'eu/c.bin')
x=lo*np.cos(np.radians(la))*111.32
# flat coordinates in km for near neighbours: a sphere in 3D
R=6371;p=np.radians(la);q=np.radians(lo);P=np.c_[np.cos(p)*np.cos(q),np.cos(p)*np.sin(q),np.sin(p)]*R;T=cKDTree(P)
pr=T.query_pairs(.5,output_type='ndarray');d=np.linalg.norm(P[pr[:,0]]-P[pr[:,1]],axis=1);w=(d*1000*1.3/1.25+60).astype(np.int32);A=np.r_[pr[:,0],pr[:,1]];B=np.r_[pr[:,1],pr[:,0]];w=np.r_[w,w];o=np.argsort(A,kind='stable')
np.searchsorted(A[o],np.arange(ns+1)).astype(np.int32).tofile(W+'eu/fi.bin');np.stack([B[o].astype(np.int32),w[o]],1).tofile(W+'eu/f.bin')
# one place per 10 km square and country: the station at home with the most departures around it
act=np.bincount(O[:,2],minlength=ns).astype(float);h=np.flatnonzero(home&(act>0));near=T.query_ball_point(P[h],.6);score=np.array([act[n].sum() for n in near])
cy=np.floor(la[h]*111.2/10).astype(int);cx=np.floor(lo[h]*np.cos(np.radians(np.floor(la[h])))*111.32/10).astype(int);key=np.stack([cc[h],cy,cx],1);_,g=np.unique(key,axis=0,return_inverse=True);g=g.ravel()
o=np.lexsort((-score,g));_,first=np.unique(g[o],return_index=True);pl=o[first];pl=pl[score[pl]>=20];S=h[pl]
r=T.query_ball_point(P[S],1.5);i=np.cumsum([0]+[len(v) for v in r]).astype(np.int32);i.tofile(W+'eu/pi.bin');np.array([(k,int(np.linalg.norm(P[k]-P[S[j]])*1000*1.3/1.25)) for j,v in enumerate(r) for k in v],np.int32).tofile(W+'eu/p.bin')
np.stack([la,lo],1).tofile(W+'eu/s.bin');np.stack([la[S],lo[S]],1).tofile(W+'eu/q.bin');np.savez(W+'eu/places.npz',la=la[S],lo=lo[S],cc=cc[S],C=C,station=S)
print(len(O),'rides',ns,'stations',len(S),'places',np.bincount(cc[S]),(home|~home).sum())
