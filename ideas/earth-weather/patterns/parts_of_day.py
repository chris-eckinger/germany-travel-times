import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from fit import *
okq=okp&((F<1300).mean(0)>.9);nf=20207
raw=lambda p,k,m:np.concatenate([np.fromfile(f'eof/{p}{i}','<u2').reshape(-1,m,4) for i in range(k)])
Fr,Tr,Sr=raw('F',4,n),raw('T',4,n),raw('S1',2,n);fine=np.loadtxt('eof/fine').astype(int);L0r=raw('L0',2,nf);fc=cell[fine]
z=np.load('eof/m32_60.npz');gg,V,U=z['g'],z['V'],z['U'];nt=len(test);w=cp*okq
dp=np.median((L0r.astype('f4')@W/40)-T[:100][:,fc],0)[:nt];E=U[tc]@V[:,1:].T+V[:,0]+np.interp(dist(tc,np.arange(n)),K,gg)+dp[:,None]
for k,nm in enumerate(('morning 6-10','midday 10-16','evening 16-20','night 20-6')):
    Fk,Tk,X=Fr[...,k]/40.,Tr[...,k]/40.,Sr[...,k]/40.
    m=(X<1300)&okq;a=np.median(Fk-F,0);b=np.median((L0r[...,k]/40.)-(L0r.astype('f4')@W/40),0)[:nt]
    b=b-np.median(a[lc[:100]])

    def acc(e,q=slice(0,160)):return 100*((st(e)==st(X))*m*w)[q].sum()/(m*w)[q].sum()
    def lst(e):
        i=np.arange(160,nt);g=m[i].all(0);return 100*((st(e[i].mean(0))==st(X[i].mean(0)))*w*g).sum()/(w*g).sum()
    x0=SF; print(f'{nm}: day estimate as it is {acc(E):.1f} | + correction of tile and place {acc(E+a+b[:,None]):.1f} ESN {lst(E+a+b[:,None]):.1f} | exact day value + the same corrections {acc(SF+a+b[:,None]):.1f} ESN {lst(SF+a+b[:,None]):.1f} | exact day value alone {acc(SF):.1f} | middle error {np.median(np.abs(E+a+b[:,None]-X)[:160][m[:160]]):.0f} min',flush=True)
