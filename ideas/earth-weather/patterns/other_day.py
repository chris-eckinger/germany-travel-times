import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from fit import *
nf=20207;A_='eofsa/';W=np.array([.4,.2,.4,0],'f4')
rd=lambda dr,p,k,m:np.concatenate([np.fromfile(f'{dr}{p}{i}','<u2').reshape(-1,m,4) for i in range(k)]).astype('f4')@W/40
Fs,Ts=rd(A_,'F',4,n),rd(A_,'T',4,n);fine=np.loadtxt('eof/fine').astype(int);fc=cell[fine];nt=len(test)
Ls0,Ls1,Qs=rd(A_,'L0',2,nf),rd(A_,'L1',2,nf),rd(A_,'Q',4,nf);nl=len(Ls0);L0,L1,Q=rd('eof/','L0',2,nf),rd('eof/','L1',2,nf),rd('eof/','Q',3,nf);k0=len(L0);g_=np.arange(nl)
dps,dts=np.median(Ls0-Ts[:nl][:,fc],0)[:nt],np.median(Ls1-Fs[:nl][:,fc],0);dpw,dtw=np.median(L0-T[:k0][:,fc],0)[:nt],np.median(L1-F[:k0][:,fc],0)
z=np.load('eof/m32_60.npz');gg,V,U=z['g'],z['V'],z['U'];Df=dist(tc,fc);sel=np.r_[np.zeros(nt,bool),np.ones(20000,bool)]
def show(nm,E,X=Qs):
    e,x=E[:,sel],X[:,sel];m=x<1300;h=st(e)==st(x);al=m.all(0);r2=np.random.default_rng(3);i=np.arange(160,nt)
    f=lambda j:(lambda a:(st(e[j].mean(0))==st(x[j].mean(0)))[a].mean())(m[j].all(0));l=[f(r2.choice(160,8,replace=False)) for _ in range(60)]
    w=[h[j][m[j]].mean() for j in range(160)];print(f'{nm:52s} one {100*h[:160][m[:160]].mean():.1f} worst {100*min(w):.0f} middle error {np.median(np.abs(e-x)[:160][m[:160]]):.0f} | list 8 {100*np.mean(l):.1f} worst {100*min(l):.0f} | ESN {100*f(i):.1f}',flush=True)
show('Mon-Thu, its own patterns',U[tc]@V[fc,1:].T+V[fc,0]+np.interp(Df,K,gg)+dtw+dpw[:,None],Q)
print('connection in all counted hours on Saturday:',(Qs[:160][:,sel]<1300).mean().round(3))
show('exact Mon-Thu shown for Saturday',Q)
show('Saturday from the Mon-Thu file unchanged',U[tc]@V[fc,1:].T+V[fc,0]+np.interp(Df,K,gg)+dtw+dpw[:,None])
wt=lambda T:np.where(T>1300,.02,1)*(1e4/(T+60)**2).astype('f4')
# shared patterns: a table of 32 x 32 numbers turns the Mon-Thu patterns into Saturday's, plus the averages of cells
lc=lc[:len(Fs)];Da=dist(lc,np.arange(n));base=np.interp(Da,K,gg);r=np.random.default_rng(5);s=ok[r.permutation(len(ok))[:3000]];UL=U[lc]
R=Fs-base;m=np.zeros(n,'f4');M=np.eye(32,dtype='f4')
We=wt(Fs)
for it in range(4):
    P=UL@M@V[:,1:].T;m=((R-P)*We).sum(0)/We.sum(0)
    B2=(R-m)[:,s];w=We[:,s];q=np.sqrt(w)
    G=np.zeros((1024,1024));b=np.zeros(1024);Vs=V[s,1:]
    for i in range(len(lc)):
        C=(Vs*w[i][:,None]).T@Vs;G+=np.kron(np.outer(UL[i],UL[i]),C);b+=np.kron(UL[i],(Vs*w[i][:,None]).T@B2[i])
    M=np.linalg.solve(G+1e-3*np.trace(G)/1024*np.eye(1024),b).reshape(32,32).astype('f4')
show('shared patterns + 1,024 numbers + averages',U[tc]@M@V[fc,1:].T+m[fc]+np.interp(Df,K,gg)+dts+dps[:,None])
show('  the same with the tile corrections of Mon-Thu',U[tc]@M@V[fc,1:].T+m[fc]+np.interp(Df,K,gg)+dtw+dpw[:,None])
U3=chunks(V[lc,1:],(Ts-base).astype('f4')-m[lc][:,None],wt(Ts),.02);show('tile side shared, place side new',U3[tc]@V[fc,1:].T+m[fc]+np.interp(Df,K,gg)+dts+dps[:,None])
F,T=Fs,Ts;import fit as eof3;eof3.lc=lc;eof3.F,eof3.T=Fs,Ts;eof3.ok=np.where((Fs<1300).mean(0)>.9)[0]
g2,V2,U2=eof3.model(32,60);show('Saturday, its own patterns',U2[tc]@V2[fc,1:].T+V2[fc,0]+np.interp(Df,K,g2)+dts+dps[:,None])
