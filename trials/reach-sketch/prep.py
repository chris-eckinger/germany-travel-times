"""Writes the network for reach.c: hops, neighbouring stations, residents per station (each tile's residents go to the nearest station)."""
import sys,os,numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','planned-changes'))
import gaps
c,out=sys.argv[1:3];s,t,T,a,b,dep,arr,fl=gaps.load(c);N=len(s['latitude_e7']);la,lo=s['latitude_e7']/1e7,s['longitude_e7']/1e7
f=np.radians(np.median(la));P=np.c_[la*111195,lo*111195*np.cos(f)]
ok=arr>=dep;print('hops',len(a),'left out',(~ok).sum())
pos=np.arange(len(T))-np.searchsorted(T,T)
np.column_stack([T,pos,a,b,dep//15,-(-arr//15),fl&1,(fl>>1)&1]).astype(np.int32).tofile(out+'/hops.bin')
tr=cKDTree(P);q=tr.query_pairs(400,output_type='ndarray');q=np.r_[q,q[:,::-1]];d=np.hypot(*(P[q[:,0]]-P[q[:,1]]).T)*1.3/1.25/15
o=np.lexsort((q[:,1],q[:,0]));q=q[o];off=np.searchsorted(q[:,0],np.arange(N+1));off.astype(np.int32).tofile(out+'/foff.bin');np.column_stack([q[:,1],np.ceil(d[o])]).astype(np.int32).tofile(out+'/foot.bin')
print('stations',N,'neighbours each',len(q)/N,'trips',T.max()+1);np.save(out+'/P.npy',P)
