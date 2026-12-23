import sys,numpy as np
R=sys.argv[1];m=np.load(R+'/m.npz');nA=int(m['nA']);c=m['cnt'][4][nA:];nm=m['names'][nA:];ll=m['ll'][nA:];org=np.fromfile(R+'/orig','<i4');P=m['ll'][org];X=np.load('X.npy');r=np.random.default_rng(3)
sh=(X[:,c>=100,0]>=0).mean(1);print('share of large stops reached at every departure, quantiles',np.quantile(sh,[0,.1,.25,.5,.75,1]).round(2));cand=np.where(c>=100)[0];X=X[:,cand].copy();X[X<0]=np.nan;F=X[...,0]+.75*(X[...,2]+X[...,3])+5*X[...,4];print('candidate stops',len(cand))
km=lambda a,b:np.hypot((a[...,0]-b[...,0])*110.6,(a[...,1]-b[...,1])*70)
for size in(2,3,5,8):
    A=[];bad=0
    for _ in range(400):
        g=r.choice(60,size,replace=False);t=X[g,:,0].mean(0);f=F[g].mean(0);u=np.isnan(t);bad+=u.all()
        if u.all(): continue
        t=np.where(u,9e9,t);f=np.where(u,9e9,f);ch=X[g,:,4].mean(0);wt=X[g,:,2].mean(0);i,j=t.argmin(),f.argmin();near=np.where(t<=t[i]+5)[0];k=near[ch[near].argmin()]
        A.append([t[j]-t[i],f[i]-f[j],ch[i]-ch[j],wt[i]-wt[j],km(ll[cand[i]],ll[cand[j]]),t[k]-t[i],ch[i]-ch[k],ch[i],km(ll[cand[i]],ll[cand[k]]),t[i]])
    A=np.array(A);far=A[:,4]>5;print(size,'people, groups',len(A),'without a common place',bad,': best place moves >5 km in',far.mean().round(2),'| over all: real minutes lost',A[:,0].mean().round(1),'felt minutes won',A[:,1].mean().round(1),'changes saved',A[:,2].mean().round(2),'| when moved: lost',A[far,0].mean().round(1),'felt won',A[far,1].mean().round(1),'changes saved',A[far,2].mean().round(2),'| within 5 min fewest changes: lost',A[:,5].mean().round(1),'saved',A[:,6].mean().round(2),'of',A[:,7].mean().round(2),'| mean trip',A[:,9].mean().round())
