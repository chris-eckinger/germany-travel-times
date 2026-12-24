# night.py : first hour of leaving the city from which the way home takes over X minutes longer than by day, up to midnight
import numpy as np
r=lambda n:np.fromfile(n,'<u2').reshape(-1,24).astype('f4');p=np.fromfile('../eof/pop.bin','<f4')
def fall(b,X=30):
    d=b[:,8:18].mean(1);slow=b[:,18:24]-d[:,None]>X;n=np.full(len(b),24,'i1')
    for h in range(5,-1,-1): n[(n==24+0*n if h==5 else n==18+h+1)&slow[:,h]]=18+h
    return n,d
if __name__=='__main__':
    P=p.sum();b=r('h01');u=r('h31')
    for nm,x in(('weekday',b),('sunday',u)):
        for X in(20,30,60):
            n,d=fall(x,X);print(nm,'+%d'%X,{h:round(100*float(p[n==h].sum()/P),1) for h in range(18,25)})
    n,d=fall(b);np.save('n.npy',n);np.save('nd.npy',d)
    for lo,hi in((0,30),(30,60),(60,90),(90,120),(120,180),(180,999)):
        k=(d>lo)&(d<=hi);print(lo,hi,'%.0f%%'%(100*p[k].sum()/P),{h:round(100*float(p[k&(n==h)].sum()/p[k].sum())) for h in range(18,25)})
