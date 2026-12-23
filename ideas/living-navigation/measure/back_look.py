import numpy as np
N=69642
def load(n,J):
    X=np.zeros((J,N),'f4')
    for q in range(4): X[np.arange(q,J,4)]=np.fromfile(f'{n}_{q}.u16','<u2').reshape(-1,N)/10
    return X
B=load('base',80);H=np.load('homes.npy');S=load('shut',2*len(H));near=np.load('near.npy');p=np.fromfile('../de2/colpop.i32','<i4').clip(0)
i,h,g=H.T; t=(B[2*i,h]+B[2*i+1,h])/2; k=np.arange(len(H)); s=(S[2*k,h]+S[2*k+1,h])/2; d=s-t; km=near[h,1]
q=lambda v:' '.join('%.0f'%x for x in np.percentile(v,[10,25,50,75,90])); print('usual',q(t),'| km to station','%.1f'%np.median(km)); print('longer by (10 25 50 75 90%)',q(d),'| under 2 min %.0f%%, over 15 %.0f%%, over 30 %.0f%%'%tuple(100*np.array([(d<2).mean(),(d>15).mean(),(d>30).mean()])))
for l,u in ((0,1),(1,2),(2,4),(4,99)): m=(km>=l)&(km<u); print('  station',l,'to',u,'km: n',m.sum(),q(d[m]))
print('link of loss with usual time %.2f, with distance to the station %.2f'%(np.corrcoef(d,t)[0,1],np.corrcoef(d,km)[0,1]))
gain=[];cost=[]
for r in range(40):
    m=np.flatnonzero(i==r)
    if len(m)<4: continue
    b=m[t[m].argmin()]; near5=m[t[m]<=t[b]+10]; a=near5[(d[near5]).argmin()]; gain.append(d[b]-d[a]); cost.append(t[a]-t[b])
gain,cost=map(np.array,(gain,cost)); print('pairs',len(gain),'best home hangs by',q(np.array([d[np.flatnonzero(i==r)[t[i==r].argmin()]] for r in range(40)])),'| among homes up to 10 min slower the safest saves',q(gain),'costs',q(cost))
m=gain>=5; print('pairs where the safest saves 5+ min:',m.sum(),'saves',q(gain[m]),'costs every day',q(cost[m]),'| share of the year out from which it pays: ',q(100*(cost[m]/gain[m])))
