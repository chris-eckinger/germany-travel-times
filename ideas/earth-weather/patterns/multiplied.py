import io,contextlib,sys
with contextlib.redirect_stdout(io.StringIO()):
    from same_test import *
def fitm(r,c0,a,its=5,lamu=.02):      # correction scaled with (base+a): a=None is the plain sum
    wt=lambda T:np.where(T>1300,.02,1)*(1e4/(T+c0)**2).astype('f4')
    s=ok[np.random.default_rng(1).permutation(len(ok))[:6000]];Y=F[:,s];D=dist(lc,s);We=wt(Y)
    H=np.stack([np.interp(D,K,np.eye(len(K))[k]) for k in range(len(K))],-1).reshape(-1,len(K)).astype('f4');q=np.sqrt(We).reshape(-1,1);gg=np.linalg.lstsq((H*q)[::23],(Y.reshape(-1,1)*q)[::23,0],rcond=None)[0]
    sc_=lambda D:(np.ones_like(D) if a is None else (np.interp(D,K,gg)+a)/300).astype('f4')
    S=sc_(D);R=((Y-np.interp(D,K,gg))/S).astype('f4');Wr=(We*S*S).astype('f4');U,_,_=np.linalg.svd(R-R.mean(0),full_matrices=False);A=np.c_[np.ones(len(lc)),U[:,:r]*20].astype('f4')
    for it in range(its):
        P=solve(A,R,Wr,1e-3);A=np.c_[np.ones(len(lc)),solve(P[:,1:],(R-P[:,:1].T).T,Wr.T,1e-3)].astype('f4')
    A[:,1:]/=A[:,1:].std(0);Da=dist(lc,np.arange(n));S=sc_(Da);g_=np.interp(Da,K,gg).astype('f4')
    V=chunks(A,((F-g_)/S).astype('f4'),(wt(F)*S*S).astype('f4'),1e-3);Uo=chunks(V[lc,1:],((T-g_)/S).astype('f4')-V[lc,:1],(wt(T)*S*S).astype('f4'),lamu)
    Df=dist(tc,fc);return (Uo[tc]@V[fc,1:].T+V[fc,0])*sc_(Df)+np.interp(Df,K,gg)
for a in sys.argv[1:]:
    a=None if a=='sum' else float(a);rep_(f'32 patterns, scale {a}',fitm(32,60,a),dt,dp)
