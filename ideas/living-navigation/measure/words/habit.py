"""How much longer are trips for somebody who always uses the same stop? Reads habit.bin (habit.c), homes.npy, all.npz."""
import numpy as np
O=np.fromfile('habit.bin','<f4').reshape(40,20000,5); h=np.load('homes.npy'); n=np.load('../laser/all.npz')['s_n'][h]
best,one,near,two,same=[O[:,:,i] for i in range(5)]; ok=(best>=15)&(best<150); print('pairs',ok.sum(),'one stop fails for some departures %.2f%%, nearest %.2f%%'%(100*(one[ok]>1e4).mean(),100*(near[ok]>1e4).mean()))
bs=lambda x:np.searchsorted([15,30,40,50,60,90,120,180,240,300,360],x)
for lo,hi in ((15,30),(30,60),(60,90),(90,150),(15,150)):
    m=ok&(best>=lo)&(best<hi); d=one[m]-best[m]; e=near[m]-best[m]; f=two[m]-best[m]
    print('%d-%d: same stop: half %.1f, quarter over %.1f, tenth over %.1f, over 10 min %.0f%% | nearest: half %.1f, quarter %.1f, tenth %.1f, over 10 %.0f%% | two stops: half %.1f, tenth %.1f, over 5: %.0f%% | habitual stop as good (1 min) at %.0f%% of the times | other colour range: same %.0f%%, nearest %.0f%%, two %.0f%%'%(lo,hi,np.median(d),*np.percentile(d,[75,90]),100*(d>10).mean(),np.median(e),*np.percentile(e,[75,90]),100*(e>10).mean(),np.median(f),np.percentile(f,90),100*(f>5).mean(),100*same[m].mean(),*[100*(bs(x[m])!=bs(best[m])).mean() for x in (one,near,two)]))
# is it a property of the home? the same homes for other goals
D=np.where(ok&(one<1e4),one-best,np.nan); half=np.arange(40)%2==0; a,b=np.nanmedian(D[half],0),np.nanmedian(D[~half],0); g=~np.isnan(a)&~np.isnan(b); print('homes: agreement between two halves of the goals r=%.2f'%np.corrcoef(a[g],b[g])[0,1])
import sys
# which homes: by number of stops in walking distance
for lo,hi in ((1,7),(7,10),(10,15),(15,99)):
    c=(n>=lo)&(n<hi); x=D[:,c]; print('stops nearby %d-%d: median %.1f, tenth over %.1f'%(lo,hi-1,np.nanmedian(x),np.nanpercentile(x,90)))
# does the order of homes change for one goal?
r=np.random.default_rng(1); s=[]
for g in range(40):
    i=np.flatnonzero(ok[g]); 
    if len(i)<50: continue
    a,b=r.choice(i,(2,4000)); m=best[g,a]+5<best[g,b]; s.append((one[g,a]>one[g,b])[m].mean())
print('pairs of homes 5+ min apart that swap: %.1f%%'%(100*np.mean(s)))
