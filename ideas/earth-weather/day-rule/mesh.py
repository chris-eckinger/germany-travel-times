import sys,numpy as np
S=sys.argv[1];sys.path.insert(0,S+'/season');import lib;lib.D=S+'/tick/lin/';la=lib.get('tiles.bin','latitude_e7','<i4')/1e7;lo=lib.get('tiles.bin','longitude_e7','<i4')/1e7;ao=lib.get('tiles.bin','access_offsets','<i4');n=len(la)
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]);pop=np.fromfile(S+'/eof/pop.bin','<f4').astype(float)
st=np.hypot(np.diff(la)*110.57,np.diff(lo)*70);print('distance to the next tile in the file, km, quantiles',np.quantile(st,[.1,.5,.9,.99]).round(2))
# groups of 7 by nearest: square blocks of the same size as a parent (about 7 tiles)
for km in(.9,1.8,3.6):
    g=np.floor(la*110.57/km).astype(np.int64)*100000+np.floor(lo*71.5/km).astype(np.int64);u,i,cn=np.unique(g,return_inverse=True,return_counts=True);r=[];o=np.argsort(i,kind='stable');s=np.r_[0,np.cumsum(cn)[:-1]]
    for j in range(0,60,6):
        a=np.fromfile(f'{S}/tick/La/{j}','<f4')[o];c=np.digitize(a,B);mn=np.minimum.reduceat(c,s);mx=np.maximum.reduceat(c,s);same=mn==mx;r.append([ (cn[same]).sum()/n,same.mean(), np.median(np.maximum.reduceat(a,s)-np.minimum.reduceat(a,s))])
    print(f'blocks {km} km: tiles per block {n/len(u):.1f}; tiles in blocks of one colour, blocks, middle spread in min',np.mean(r,0).round(2))
