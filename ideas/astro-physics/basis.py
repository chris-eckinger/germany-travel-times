# basis.py FOLDER : a few places stand for the list; the list changes afterwards. Are new weights for the same places enough? Reduced-basis idea.
# All 47 values are known at a few control tiles (searches in the opposite direction). There the places are chosen greedily and the weights fitted.
import numpy as np,sys
from scipy.optimize import nnls
S=sys.argv[1]+'/out/';L=lambda f:np.fromfile(S+f,'<u2').reshape(-1,19989,24).astype('f4')
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);step=lambda v:np.searchsorted(B,v,'left');D=np.zeros(24);D[6:22]=1/16
def fit(A,b,k):                                          # A: control values x places; b: the wanted mean there; greedy: always the place that lowers the error most
    chosen=[]
    for _ in range(k):
        e=[(nnls(A[:,chosen+[j]],b)[1],j) if j not in chosen else (np.inf,j) for j in range(A.shape[1])];chosen.append(min(e)[1])
    return chosen
def weights(A,b,c,w):                                    # a heavy extra row keeps the sum of the weights at 1
    big=1e3*np.abs(b).mean();x=nnls(np.vstack([A[:,c],np.full(len(c),big)]),np.r_[b,big])[0];return x
for d in '10':
    H=L(f'ref{d}e')[:,:,6:22];X=H.mean(2);G=X.shape[0];rng=np.random.default_rng(5);out={}
    for draw in range(8):
        t=rng.choice(19989,16,replace=False);A=H[:,t].reshape(G,-1).T;test=np.setdiff1d(np.arange(19989),t)
        for k in (8,12,16):
            full=np.ones(G)/G;c=fit(A,A@full,k)
            p=rng.permutation(G);cases={'the list itself':full,'8 places doubled':np.where(np.isin(np.arange(G),p[:8]),2.,1.),'8 taken out':np.where(np.isin(np.arange(G),p[:8]),0.,1.),'half taken out':np.where(np.isin(np.arange(G),p[:23]),0.,1.),'only 8 left':np.where(np.isin(np.arange(G),p[:8]),1.,0.)}
            for name,w in cases.items():
                w=w/w.sum();true=step(w@X[:,test]);same=weights(A,A@w,c,w)@X[c][:,test];c2=fit(A,A@w,k);new=weights(A,A@w,c2,w)@X[c2][:,test]
                out.setdefault((k,name),[]).append((np.mean(step(same)==true),np.mean(step(new)==true),len(set(c2)-set(c))))
    for (k,name),v in out.items():
        v=np.array(v);print(f'direction {d}, {k} places, {name}: same places, new weights {100*v[:,0].mean():.1f}% (worst {100*v[:,0].min():.1f}); chosen anew {100*v[:,1].mean():.1f}% (worst {100*v[:,1].min():.1f}), needs {v[:,2].mean():.0f} new searches')
