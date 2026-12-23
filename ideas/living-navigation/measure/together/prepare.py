import sys,numpy as np; W=sys.argv[1]; sys.path.insert(0,W+'/prep')
from container import read_container
h,t=read_container(W+'/data/built/native/stations.raw.bin'); print({k:(v.dtype.str,len(v)) for k,v in t.items()})
x,y=t['longitude_e7']/1e7,t['latitude_e7']/1e7; n=len(x)
H=np.memmap(W+'/data/built/native/hops-saturday.bin',dtype='<i4',mode='r',offset=32).reshape(-1,6)
H=np.asarray(H[(H[:,3]<=20*3600)&(H[:,2]>=0)]); H=H[np.lexsort((-H[:,3],-H[:,2]))]; print(len(H),H[:2])
H.astype('<i4').tofile('hops.bin')
s=np.bincount(H[:,0],minlength=n)
# candidate: busiest station of every 15 km cell, at least 40 departures
g={}
for i in np.argsort(-s): 
    k=(int(X[i]//12000),int(Y[i]//12000)); 
    if s[i]>=30 and k not in g: g[k]=i
C=np.array(list(g.values()),dtype='<i4'); C.tofile('cand.bin'); print('cand',len(C)); np.savez('st.npz',X=X,Y=Y,s=s,n=n)
