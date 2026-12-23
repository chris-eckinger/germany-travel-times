import numpy as np,sys
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);st=lambda v:np.searchsorted(B,v,'left');D=np.zeros(24);D[6:22]=1/16
x=np.fromfile(sys.argv[1],'<u2');x=x.reshape(-1,3,19989,24);a,u,t=x[:,0],x[:,1],x[:,2]
print(sys.argv[1],'places',len(x),'| all below ticket broken:',(t<a).sum(),'| unmarked below true:',(u<t).sum(),'| sure but wrong:',((u==a)&(t!=a)).sum())
sure=((u==a)|0)[:,:,6:22].all(2);T=t@D;U=u@D;A=a@D;near=T<=180
f=lambda v:f'{100*np.mean(v):.1f} ({100*np.min(v):.1f})'
print(' tiles sure in every hour 6-22:',f(sure.mean(1)),'| of tiles within 3 h by ticket:',f([s[n].mean() for s,n in zip(sure,near)]),'| colour right, old map unchanged:',f((st(A)==st(T)).mean(1)),'| unmarked:',f((st(U)==st(T)).mean(1)),'| unmarked within 3 h:',f([(st(q)==st(r))[n].mean() for q,r,n in zip(U,T,near)]))
