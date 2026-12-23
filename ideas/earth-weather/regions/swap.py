import sys;from eulib import *
C=list(map(int,open(S+'swc').read().split()))
for d in 'tf':
    z=np.fromfile(S+'eu/sw'+d,'<u2').reshape(len(C),49,24).astype(float)
    Bz=np.stack([z[:,:,list(h)].mean(2) for h in (range(6,10),range(10,16),range(16,20))],2);gz=(z[:,:,6:20]>=1440).any(2)
    b,g=load(d,np.array(C));b=b.transpose(1,0,2);g=g.T
    print(d,'pairs',g.size,'mean-of-hours differences over 0.3 min:',(np.abs(Bz-b)>.3).sum(),'of',b.size,'largest %.2f'%np.abs(Bz-b).max(),'gaps differ',(gz!=g).sum())
