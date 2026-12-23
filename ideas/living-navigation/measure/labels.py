import os,sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from lib import *
def fit(T,D,n,cand=12):            # T: K x Q times from every landmark, D: K x K. returns gateways and added minutes, Q x n
    K,Q=T.shape; G=np.zeros((Q,n),np.int32); t=np.zeros((Q,n),np.float32)
    c=np.argpartition(T,min(cand,K-1),axis=0)[:cand]           # the landmarks nearest in time
    wt=1/(T+30)
    for lo_ in range(0,Q,2000):
        s=slice(lo_,min(Q,lo_+2000)); Ts=T[:,s]; cs=c[:,s]; w=wt[:,s]; diff=Ts[None]-D.T[cs].transpose(0,2,1)      # cand x K x q
        qs=np.quantile(diff,[.1,.3,.5],axis=1)                                       # 3 x cand x q
        cur=np.full(Ts.shape,1e6,np.float32)
        for k in range(n):
            best=np.full(Ts.shape[1],np.inf); bi=np.zeros(Ts.shape[1],int); bq=np.zeros(Ts.shape[1],int)
            for j in range(len(cs)):
                for u in range(3):
                    e=(np.abs(np.minimum(cur,Ts-diff[j]+qs[u,j])-Ts)*w).mean(0); m=e<best; best[m]=e[m]; bi[m]=j; bq[m]=u
            r=np.arange(Ts.shape[1]); G[s,k]=cs[bi,r]; t[s,k]=np.maximum(qs[bq,bi,r],0); cur=np.minimum(cur,D[:,G[s,k]]+t[s,k])
    return G,t
def estimate(Gp,tp,G,t,D,walk):
    out=walk.copy()
    for i in range(len(Gp)):
        via=(D[Gp[i]]+tp[i][:,None]).min(0)          # from the place to every landmark
        out[i]=np.minimum(out[i],(via[G]+t).min(1))
    return out
if __name__=='__main__':
    pop=np.fromfile(S+'/colpop.i32',np.int32); R,have=rows(); print('rows',have.sum(),'of',len(have)); O=overall(R); rng=np.random.default_rng(1)
    first=NA+NT; q=first+np.sort(rng.choice(C-first,5000,False,p=pop[first:]/pop[first:].sum()))
    tv=np.arange(NT); true=O[tv][:,q]; W=np.stack([km(sla[i],slo[i],la[q],lo[q]) for i in tv]).astype(np.float32)*1.33/4.8*60
    for K,n in ((64,2),(128,2),(256,2),(512,2),(512,3)):
        A=O[NT:NT+K]; D=A[:,:K]; G,t=fit(A[:,q],D,n); Gp,tp=fit(A[:,NA+tv],D.T,3)
        est=estimate(Gp,tp,G,t,D,W); print(f'K={K} gateways={n}  bytes: {K*K//1024} kB + {(C-first)*2*n//1024} kB'); print(score(est,true)); 
