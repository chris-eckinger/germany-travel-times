# The choice of the 8 places that stand for a list, and their weights (estimator of ideas/earth-weather/regions/plan.py, for lists with weights)
from eulib import *
def solve(Z,Y,c,share,k,places,lam=32):                 # their estimator: the weight of each place goes to its nearest representative, then a fit that stays close to it
    a=np.linalg.norm(places[:,None]-places[c][None],axis=2).argmin(1);w0=np.bincount(a,share,k);A=Z[:,c];R=np.eye(k)*(lam*k)**2
    K=np.linalg.solve(A.T@A+R,A.T);w=w0+K@(Y-A@w0);e=(Y-A@w)/(1-np.einsum('ij,ji->i',A,K));return np.sqrt((e**2).mean()),w
def choose(Z,share,rng,forced,places,k=8):
    Y=Z@share;c=np.r_[forced,[i for i in medoids(places,k,rng) if i not in forced]][:k].astype(int);b=solve(Z,Y,c,share,k,places)
    for _ in range(2):
        for i in range(len(forced),k):
            for o in np.where(share>0)[0]:
                if o in c:continue
                t=c.copy();t[i]=o;x=solve(Z,Y,t,share,k,places)
                if x[0]<b[0]:b=x;c=t
    return c
