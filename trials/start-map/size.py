"""size.py SCRATCH: how large a file with one value per large tile gets, in the page's order of tiles."""
import numpy as np,zlib,sys
S=sys.argv[1]+'/';m=np.load(S+'rk/mean.npy');reg=np.load(S+'ea/large_region.npy');z=lambda b:len(zlib.compress(b.tobytes(),9))/1e6
B=np.array([720,780,840,900,960,1020,1080,1200,1320,1410]);k=np.searchsorted(B,m,'right').astype('u1');print('shade only: %.2f MB'%z(k),'two in a byte: %.2f'%z(np.r_[k,0][:len(k)//2*2].reshape(-1,2)@np.array([1,16],'u1')))
for q in (1,2,5,10):
    v=np.round(m/q).astype('i4');d=np.diff(v,prepend=0);zz=((d<<1)^(d>>31)).astype('u2');print('minutes in steps of',q,': %.2f MB'%z(zz.view('u1').reshape(-1,2).T.copy()))
