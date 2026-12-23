import numpy as np,sys,time
n=77891;W=np.array([.4,.2,.4,0],'f4')
g=lambda p:np.concatenate([np.fromfile(f'eof/{p}{i}','<u2').reshape(-1,n,4) for i in ((0,1,2,3) if p in'FT' else (0,1))]).astype('f4')@W/40
F,T,SF,ST=g('F'),g('T'),g('S1'),g('S0')
rep=np.loadtxt('eof/reps').astype(int);land=np.loadtxt('eof/land').astype(int);test=np.loadtxt('eof/test').astype(int);cell=np.fromfile('eof/cell7.bin','<i4');cp=np.load('eof/cp.npy');pos=np.load('eof/pos.npy').astype('f4')
lc=cell[land];tc=cell[test];X=pos[rep]
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);st=lambda v:np.searchsorted(B,v,'left')
K=np.array([0,2,5,10,15,20,30,40,60,80,110,150,200,300,450,700,1200.]);dist=lambda a,b:np.linalg.norm(X[a][:,None]-X[b][None],axis=2)
rng=np.random.default_rng(1);ok=np.where((F<1300).mean(0)>.9)[0];okp=(T<1300).mean(0)>.9
def solve(A,Y,Wt,lam):
    G=np.einsum('ij,ik,il->jkl',Wt,A,A,optimize=True)+lam*np.eye(A.shape[1],dtype='f4')[None];b=np.einsum('ij,ik,ij->jk',Wt,A,Y,optimize=True);return np.linalg.solve(G.astype('f8'),b[...,None].astype('f8'))[...,0].astype('f4')
def chunks(A,Y,Wt,lam):return np.concatenate([solve(A,Y[:,i:i+4000],Wt[:,i:i+4000],lam) for i in range(0,Y.shape[1],4000)])
def model(r,c0,lamu=.02,its=5):
    wt=lambda T:np.where(T>1300,.02,1)*(1e4/(T+c0)**2).astype('f4')
    s=ok[rng.permutation(len(ok))[:6000]];Y=F[:,s];D=dist(lc,s);We=wt(Y);H=np.stack([np.interp(D,K,np.eye(len(K))[k]) for k in range(len(K))],-1).reshape(-1,len(K)).astype('f4');q=np.sqrt(We).reshape(-1,1)
    fitg=lambda E:np.linalg.lstsq((H*q)[::23],(E.reshape(-1,1)*q)[::23,0],rcond=None)[0]
    gg=fitg(Y);R=Y-np.interp(D,K,gg);U,sv,V=np.linalg.svd(R-R.mean(0),full_matrices=False);A=np.c_[np.ones(len(lc)),U[:,:r]*20].astype('f4')
    for it in range(its):
        P=solve(A,R,We,1e-3);A2=solve(P[:,1:],(R-P[:,:1].T).T,We.T,1e-3);A=np.c_[np.ones(len(lc)),A2].astype('f4')
        if it<its-1:gg=fitg(Y-A@P.T);R=(Y-np.interp(D,K,gg)).astype('f4')
    s2=A[:,1:].std(0);A[:,1:]/=s2
    V=chunks(A,(F-np.interp(dist(lc,np.arange(n)),K,gg)).astype('f4'),wt(F),1e-3)
    Uo=chunks(V[lc,1:],(T-np.interp(dist(lc,np.arange(n)),K,gg)).astype('f4')-V[lc,:1],wt(T),lamu)
    return gg,V,Uo
def quant(M):
    c=np.quantile(np.abs(M),.9995,axis=0)/127;return (np.clip(np.round(M/c),-127,127)*c).astype('f4')
def score(E,X_,name):
    w=cp*okq;w=w/w.sum();a=okq/okq.sum();hit=st(E)==st(X_);cl=[(0,60),(60,120),(120,240),(240,360),(360,1300)]
    ne=hit[:160];tx=X_[:160]
    s=f'{name}: one, by residents {100*(ne@w).mean():.1f}% by area {100*(ne@a).mean():.1f}% worst place {100*(ne@w).min():.0f} | '
    s+=' '.join(f'{x}-{y}: {100*((ne&(tx>=x)&(tx<y))*w).sum()/(((tx>=x)&(tx<y))*w).sum():.0f}% med {np.median(np.abs(E[:160]-tx)[(tx>=x)&(tx<y)&(w>0)]):.0f}' for x,y in cl)
    for k in (2,4,8,25):
        h=[]
        for _ in range(60):
            i=rng.choice(160,k,replace=False);h.append((st(E[i].mean(0))==st(X_[i].mean(0)))@w)
        s+=f' | list {k}: {100*np.mean(h):.1f} ({100*min(h):.0f})'
    i=np.arange(160,len(test));e,x=E[i].mean(0),X_[i].mean(0);h=st(e)==st(x);s+=f' | ESN 47: {100*h@w:.1f} area {100*h@a:.1f} mean err {np.abs(e-x)@w:.1f}'
    print(s,flush=True)
if __name__=='__main__':
    okq=okp&((F<1300).mean(0)>.9);print('cells used',okq.mean(),'commonest step, one place:',np.mean([np.bincount(st(SF[i]),cp*okq).max()/(cp*okq).sum() for i in range(160)]))
    for a in sys.argv[1:]:
        r,c0=map(int,a.split(','));t0=time.time();gg,V,U=model(r,c0);V8,U8=quant(V),quant(U);Dt=np.interp(dist(tc,np.arange(n)),K,gg)
        for q,(v,u) in {'':(V,U),' 8 bit':(V8,U8)}.items():
            score(u[tc]@v[:,1:].T+v[:,0]+Dt,SF,f'r{r} w{c0}{q} from')
            if not q:score(v[tc,1:]@u.T+v[tc,:1]+Dt,ST,f'r{r} w{c0} to')
        np.savez(f'eof/m{r}_{c0}.npz',g=gg,V=V,U=U);print(time.time()-t0)
