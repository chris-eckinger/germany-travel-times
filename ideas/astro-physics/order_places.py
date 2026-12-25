# order_places.py FOLDER : (1) places are added to a list that already has its few representatives; (2) which place of a list to work out first
import sys,numpy as np
from scipy.optimize import nnls
S=sys.argv[1]+'/out/';L=lambda f:np.fromfile(S+f,'<u2').reshape(-1,19989,24).astype('f4')
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);step=lambda v:np.searchsorted(B,v,'left')
def fit(A,b,k):
    c=[]
    for _ in range(k):c.append(min((nnls(A[:,c+[j]],b)[1],j) for j in range(A.shape[1]) if j not in c)[1])
    return c
def weights(A,b,c):
    big=1e3*np.abs(b).mean();return nnls(np.vstack([A[:,c],np.full(len(c),big)]),np.r_[b,big])[0]
for d in '10':
    H=L(f'ref{d}e')[:,:,6:22];X=H.mean(2);G=len(X);rng=np.random.default_rng(7);add={};order={}
    for draw in range(8):
        t=rng.choice(19989,16,replace=False);A=H[:,t].reshape(G,-1).T;test=np.setdiff1d(np.arange(19989),t)
        for new in (1,4,8,16):                            # the representatives were chosen without the new places
            p=rng.permutation(G);old=p[new:]
            for k in (12,16):
                c=old[fit(A[:,old],A[:,old].mean(1),k)];true=step(X[:,test].mean(0));b=A.mean(1)
                plain=(len(old)*weights(A,A[:,old].mean(1),c)@X[c][:,test]+X[p[:new]][:,test].sum(0))/G      # the new places worked out exactly on top
                add.setdefault((k,new),[]).append((np.mean(step(weights(A,b,c)@X[c][:,test])==true),np.mean(step(plain)==true)))
        for size in (8,20,47):
            i=rng.permutation(G)[:size];a=A[:,i];b=a.mean(1);true=step(X[i][:,test].mean(0));g=fit(a,b,min(size,16))
            for k in (1,2,3,4,6,8,12,16):
                if k>=size:continue
                r=list(range(k));f=g[:k];V=X[i][:,test];ok=lambda w,c:np.mean(step(w@V[c])==true)
                order.setdefault((size,k),[]).append((ok(np.ones(k)/k,r),ok(weights(a,b,r),r),ok(weights(a,b,f),f)))
    for (k,n),v in sorted(add.items()):v=100*np.array(v);print(f'direction {d}, {k} representatives, {n} places added: only new weights {v[:,0].mean():.1f}% (worst {v[:,0].min():.1f}); new places searched as well {v[:,1].mean():.1f}% (worst {v[:,1].min():.1f})')
    for (s,k),v in sorted(order.items()):v=100*np.array(v);print(f'direction {d}, list of {s}, first {k} finished: any order, plain mean {v[:,0].mean():.0f}%; any order, fitted weights {v[:,1].mean():.0f}%; best order, fitted weights {v[:,2].mean():.0f}% (worst {v[:,2].min():.0f})')
