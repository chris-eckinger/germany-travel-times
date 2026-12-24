# turn.py DAY.con WALKS OUT : turn a timetable round in time, so that the search "from" gives "to". Two days in a row, 26 h back from 02:00
import sys,numpy as np
c=np.fromfile(sys.argv[1],'<i4').reshape(-1,6);T=c[:,0].max()+1
y=c.copy();y[:,3:5]-=86400;y[:,0]+=T;a=np.concatenate([c,y]);K=93600
b=np.empty_like(a);b[:,0]=a[:,0];b[:,1]=a[:,2];b[:,2]=a[:,1];b[:,3]=K-a[:,4];b[:,4]=K-a[:,3];b[:,5]=((a[:,5]&1)<<1)|((a[:,5]>>1)&1)
b=b[(b[:,3]>=21600)&(b[:,3]<158400)];_,t=np.unique(b[:,0],return_inverse=True);b[:,0]=t
o=np.lexsort((-np.arange(len(b)),b[:,4],b[:,3]));b[o].astype('<i4').tofile(sys.argv[3]+'.con')
w=np.fromfile(sys.argv[2],'<i4').reshape(-1,3);w[:,[1,0,2]].copy().tofile(sys.argv[3]+'_walks')
