# Idea 14, rule for the moved pin: colours that are right on the tiles not yet exact (150 min and more),
# and whether the spread of the differences on the exact tiles (60 to 150 min) warns of a bad case.
import numpy as np
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);st=lambda v:np.searchsorted(B,v,'left');D=np.zeros(24);D[6:22]=1/16
ok=lambda a,b:100*np.mean(st(a)==st(b));R=[]
for f,K in (('np',(.5,1,2)),('nf',(3,5,10))):
    for i in range(32):
        for d in '01':
            x=np.fromfile(f'lab/{f}_{d}_{i}','<u2').reshape(7,19989,24)@D;o=x[0]
            for j,k in enumerate(K):
                t=x[4+j];e=(t>=60)&(t<150);r=t>=150
                if e.sum()<5: continue
                q=(t-o)[e];m=np.median(q);s=np.subtract(*np.percentile(q,(75,25)));R.append((k,ok(o[r],t[r]),ok(o[r]+m,t[r]),abs(m),s,e.sum(),d=='1',100*np.mean(np.abs(o[r]+m-t[r])>15)))
R=np.array(R,float)
def line(n,q): print(n,len(q),'cases | old %.1f (%.1f) | with number %.1f, worst tenth %.1f (%.1f) | off by over 15 min %.1f%% | size of number %.0f, spread %.0f'%(q[:,1].mean(),q[:,1].min(),q[:,2].mean(),np.percentile(q[:,2],10),q[:,2].min(),q[:,7].mean(),np.median(q[:,3]),np.median(q[:,4])))
for k in (.5,1,2,3,5,10): line(f'{k} km',R[R[:,0]==k])
for lo,hi in ((0,3),(3,6),(6,10),(10,20),(20,999)): line(f'spread {lo}-{hi}',R[(R[:,4]>=lo)&(R[:,4]<hi)])
for k in (.5,1,2,3,5,10):
    for s in (6,10):
        q=R[(R[:,0]==k)&(R[:,4]<s)]
        if len(q): line(f'{k} km, spread under {s}',q)
print('correlation spread / right colours %.2f, number %.2f'%(np.corrcoef(R[:,4],R[:,2])[0,1],np.corrcoef(R[:,3],R[:,2])[0,1]))
