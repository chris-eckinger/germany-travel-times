import numpy as np
from lib import *
w=np.fromfile('residents.bin','<f4').astype(float);K=['weekday','friday','saturday','sunday'];nxt={'weekday':'weekday','friday':'saturday','saturday':'sunday','sunday':'weekday'}
A={k:np.load(k+'.npy') for k in K};R=w>0;print('residents',w.sum()/1e6,'tiles with',R.sum(),'corr check: dense tiles have service',np.average((A['weekday'][:,:24].sum(1)>0),weights=w))
last={};first={};n={}
for k in K:
    E=A[k][:,4:28].astype(int).copy();E[:,20:24]+=A[nxt[k]][:,0:4]   # hours 4..27
    any_=E>0;last[k]=np.where(any_.any(1),4+24-1-any_[:,::-1].argmax(1),0);n[k]=any_.sum(1);first[k]=np.where(any_.any(1),4+any_.argmax(1),0)
    np.save('last_'+k,last[k])
B=[0,4,17,19,20,21,22,23,24,28]
print('share of residents by hour of the last arrival; none | before 17 | 17,18 | 19 | 20 | 21 | 22 | 23 | after midnight')
for k in K: print(k,np.round([100*w[(last[k]>=B[i])&(last[k]<B[i+1])].sum()/w.sum() for i in range(9)],1),'hours with service, middle',np.median(np.repeat(n[k][R],np.minimum(np.ceil(w[R]/20),500).astype(int))))
g=lambda l:np.digitize(l,[4,20,22,24])  # 0 none 1 before 20 2 20-21 3 22-23 4 after midnight
J=np.zeros((5,5));np.add.at(J,(g(last['weekday']),g(last['sunday'])),w);print('rows weekday, columns Sunday (none,<20,20-21,22-23,>=24), % of residents\n',(100*J/w.sum()).round(1))
# does the usual daytime level already say it? tiles with the same number of daytime arrivals
day=A['weekday'][:,8:18].sum(1);lw=g(last['weekday'])
for lo,hi in ((1,10),(10,20),(20,40),(40,80),(80,160),(160,10**9)):
    k=(day>=lo)&(day<hi);print(f'{lo}-{hi} arrivals 8-18h: residents {100*w[k].sum()/w.sum():.1f}%, evening class',(100*np.bincount(lw[k],w[k],5)/w[k].sum()).round(0),'Sunday',(100*np.bincount(g(last['sunday'])[k],w[k],5)/w[k].sum()).round(0))
