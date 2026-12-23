# does "how much slower is the evening" say something about a place that the average does not?
from lib import *
from scipy.stats import spearmanr
first=NA+NT; R,_=rows(); R=np.asarray(R)[:NT,first:].astype(float); print('shape',R.shape,'parts: 6-10, 10-16, 16-20, 20-6')
pop=np.fromfile(S+'/colpop.i32',np.int32)[first:].astype(float)
day=R[...,1]; night=R[...,3]; scale=1 if np.median(day)<1500 else 10; day/=scale; night/=scale
rowsum=[]
for i in range(NT):
    k=(day[i]>20)&(day[i]<=120)&(pop>0)          # towns and villages up to two hours away by day
    if k.sum()<5: continue
    w=pop[k]; rowsum.append(((w*day[i][k]).sum()/w.sum(),(w*night[i][k]).sum()/w.sum(),w.sum()))
a=np.array(rowsum); extra=a[:,1]-a[:,0]; q=np.percentile(extra,[10,50,90]).round()
print(len(a),'of',NT,'tiles; night minus midday, minutes, lowest tenth, middle, highest tenth',q)
print('agreement in order with midday time',round(spearmanr(a[:,0],extra)[0],2),'with residents within 2 h',round(spearmanr(a[:,2],extra)[0],2))
f=np.digitize(a[:,2],np.quantile(a[:,2],[.25,.5,.75]))
for g in range(4): print('quarter',g+1,'by residents within 2 h: extra lowest tenth, middle, highest tenth',np.percentile(extra[f==g],[10,50,90]).round())
