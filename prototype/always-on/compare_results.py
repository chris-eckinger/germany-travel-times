import numpy as np,sys
a=np.fromfile(sys.argv[1],'<u2').reshape(-1,24).astype(int);b=np.fromfile(sys.argv[2],'<u2').reshape(-1,24).astype(int);home=int(sys.argv[3])
B=[15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1439]
d=a!=b;print('tiles',len(a),'hours differing',d.sum(),'faster than today',(a<b).sum(),'largest',np.abs(a-b).max());c=np.searchsorted(B,a)!=np.searchsorted(B,b);print('other colour per tile-hour %.5f%%'%(100*c.mean()),'connected %.1f%%'%(100*(b<1440).mean()))
m=np.searchsorted(B,np.round(a.mean(1)))!=np.searchsorted(B,np.round(b.mean(1)));print('other colour of the daily mean: tiles',m.sum(),'home',m[:home].sum(),'rows differing home/abroad',d[:home].any(1).sum(),d[home:].any(1).sum())
