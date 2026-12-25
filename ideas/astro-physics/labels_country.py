import numpy as np
la=np.load('eu/eula.npy');T=np.arange(0,len(la),81);D=np.zeros(24);D[6:22]=1/16;B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);st=lambda v:np.searchsorted(B,v,'left')
f=lambda v:' '.join(f'{100*x:.1f}' for x in v)
for c,a,b in (('nl',1623016,1679902),('cz',1802182,1910000),('dk',1679902,1754473)):
  for d in '01':
    x=np.fromfile(f'lab/off_{c}{d}','<u2').reshape(-1,3,len(T),24)[...,6:22];out=(T<a)|(T>=b);A,U,V=x[:,0][:,out],x[:,1][:,out],x[:,2][:,out];sure=(A==U).all(2);same=(A==V).all(2);W=np.full(16,1/16)
    print(c,d,'sure per place',f(sure.mean(1)),'| really unchanged',f(same.mean(1)),'| sure but wrong hours',int(((A==U)&(A!=V)).sum()),'| all<=true broken',int((V<A).sum()),'| sure in Germany %.1f'%(100*sure[:,T[out]<1619098].mean()),'| colour same %.1f'%(100*(st(A@W)==st(V@W)).mean()),'| rest: colour from unmarked %.1f'%(100*(st(U@W)==st(V@W)).mean()))
    cs=100*(st(A@W)==st(V@W)).mean(1);dd=np.abs(A@W-V@W);ex=np.sort(dd.max(0))[-1];print('   colour same, worst place %.2f'%cs.min(),'largest difference %.0f min'%ex,'tiles off by over 10 min, worst place %.2f%%'%(100*(dd>10).mean(1).max()))
