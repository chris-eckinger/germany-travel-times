import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from same_test import *
import lzma
al=np.arange(nt,nf);r0=np.median(L0-T[:100][:,fc],0);off=np.round((r0+dt)/8)*4
p=np.unique(off[al],return_counts=True)[1]/len(al);offkb=-(p*np.log2(p)).sum()*1619098/8/1e3
def size(I):
    b=0
    for k in range(I.shape[1]):
        a=I[:,k];b+=min(len(lzma.compress(x.astype('i1' if np.abs(x).max()<128 else '<i2').tobytes(),preset=6)) for x in (a,np.diff(a,prepend=0)))
    return b/1e3
for name in ('m16_60','m32_60'):
    z=np.load(f'eof/{name}.npz');gg,V,U=z['g'],z['V'],z['U'];m=V[:,0];Dt=np.interp(dist(tc,fc),K,gg)
    C_=np.linalg.cholesky(np.cov(U[okq].T)+1e-9*np.eye(U.shape[1]));u=U@np.linalg.inv(C_).T;w=V[:,1:]@C_;_,_,R=np.linalg.svd(w[okq][::5],full_matrices=False);u=u@R.T;w=w@R.T;sg=w[okq].std(0)
    for s in (1,2,3):
        qw=np.round(np.clip(w,-1200*s,1200*s)/s);qu=np.round(u*sg/s);m2=np.round(m/4)*4;W2=qw*s;U2=qu*s/sg;qw[~okq]=0;qu[~okq]=0
        a,b_,c=size(qw),size(qu),size(np.round(np.where(okq,m,0)/4)[:,None])
        E=U2[tc]@W2[fc].T+m2[fc]+Dt+off+off[:nt,None];e,x=E[:,sel],Q[:,sel];h=st(e)==st(x);i=np.arange(160,nt);r2=np.random.default_rng(3)
        l=[(st(e[j].mean(0))==st(x[j].mean(0))).mean() for j in [r2.choice(160,8,replace=False) for _ in range(60)]];hs=h[:160].mean(1)
        print(f'{name[1:3]} step {s}: kB {a:.0f}+{b_:.0f}+{c:.0f}+offsets {offkb:.0f} = {a+b_+c+offkb:.0f} | one {100*h[:160].mean():.1f} worst {100*hs.min():.0f} list 8 {100*np.mean(l):.1f} worst {100*min(l):.0f} ESN {100*(st(e[i].mean(0))==st(x[i].mean(0))).mean():.1f}',flush=True)
