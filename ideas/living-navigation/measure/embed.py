# smaller maps in the head: (a) every cell gets a point in d dimensions and a "climb"; time = distance + both climbs  (b) a few broad patterns (rank r)
import time; from labels import *
from scipy.spatial import cKDTree
first=NA+NT; pop=np.fromfile(S+'/colpop.i32',np.int32); R,_=rows(); O=overall(R); K=512; A=O[NT:NT+K].astype(np.float64); D=(A[:,:K]+A[:,:K].T)/2
rng=np.random.default_rng(1); q=first+np.sort(rng.choice(C-first,5000,False,p=pop[first:]/pop[first:].sum())); tv=np.arange(NT)
tr=cKDTree(np.c_[la[first:],lo[first:]*.63]); pc=first+tr.query(np.c_[sla[:NT],slo[:NT]*.63])[1]; true=O[tv][:,q]
def line(n,e): 
    s=np.abs(step(e)-step(true)); print(f'{n:34s} right {100*(s==0).mean():.0f}%  within one {100*(s<=1).mean():.0f}%  middle error {np.median(np.abs(e-true)):.0f} min  | under 2 h {100*(s[true<120]==0).mean():.0f}%, 2-6 h {100*(s[(true>=120)&(true<360)]==0).mean():.0f}%',flush=True)
def solve(X,h,T,Y,g,it=25,lam=1.):   # points Y (n,d) and climbs g (n) from times T (n,k) to fixed points X, h
    for _ in range(it):
        df=Y[:,None]-X[None]; r=np.sqrt((df**2).sum(-1))+1e-3; e=r+h+g[:,None]-T; w=1/(T+60)**2*1e4
        J=np.concatenate([df/r[...,None],np.ones(r.shape+(1,))],-1); H=np.einsum('nki,nk,nkj->nij',J,w,J)+lam*1e-3*np.eye(J.shape[-1]); b=np.einsum('nki,nk,nk->ni',J,w,e)
        d=np.linalg.solve(H,b[...,None])[...,0]; d*=np.minimum(1,60/(np.abs(d).max(-1,keepdims=True)+1e-9)); Y=Y-.7*d[:,:-1]; g=np.maximum(g-.7*d[:,-1],0)
    return Y,g
for d in (2,3,5,8):
    t0=time.time(); B2=D**2; J=np.eye(K)-1/K; w,V=np.linalg.eigh(-J@B2@J/2); X=V[:,-d:]*np.sqrt(np.maximum(w[-d:],1)); h=np.full(K,10.)
    for _ in range(12):
        T=D.copy(); np.fill_diagonal(T,0); X2,h2=solve(X,h,T,X,h,1); X=(X+X2)/2; h=(h+h2)/2
    near=np.argmin(A[:,np.r_[q,pc]],0); Y,g=[],[]
    for s in np.array_split(np.arange(len(near)),12):
        y,gg=solve(X,h,A[:,np.r_[q,pc][s]].T,X[near[s]]+rng.normal(0,1,(len(s),d)),np.full(len(s),20.),15); Y.append(y); g.append(gg)
    Y=np.concatenate(Y); g=np.concatenate(g); a=len(q); e=np.sqrt(((Y[a:,None]-Y[None,:a])**2).sum(-1))+g[a:,None]+g[None,:a]
    line(f'point in {d} dimensions + climb',e); print(f'   {time.time()-t0:.0f} s; raw {68890*(d+1)//1024} kB at one byte each')
M=D; w,V=np.linalg.eigh(M); o=np.argsort(-np.abs(w))
for r in (4,8,16,32):
    U=V[:,o[:r]]; P=A[:,np.r_[q,pc]].T@U/w[o[:r]]; a=len(q); line(f'{r} broad patterns',(P[a:]*w[o[:r]])@P[:a].T)
