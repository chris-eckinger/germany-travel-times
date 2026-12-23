# two levels: global patterns, then a few local ones per zone of places for the cells up to 150 km around the zone
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from multiplied import *
wt=lambda T:np.where(T>1300,.02,1)*(1e4/(T+60)**2).astype('f4');Df=dist(tc,fc);nt=len(tc)
def show(nm,E):
    e,x,d=E[:,sel],Q[:,sel],Df[:,sel];h=st(e)==st(x);y=x[:160];hh=h[:160];r2=np.random.default_rng(3);l=[(st(e[j].mean(0))==st(x[j].mean(0))).mean() for j in [r2.choice(160,8,replace=False) for _ in range(60)]];i=np.arange(160,nt)
    print(f'{nm:44s} one {100*hh.mean():.1f} worst {100*hh.mean(1).min():.0f} | '+' '.join(f'{a}-{b}: {100*hh[(y>=a)&(y<b)].mean():.0f}' for a,b in ((0,60),(60,120),(120,240),(240,360)))+f' | within 150 km {100*hh[d[:160]<=150].mean():.1f} | list 8 {100*np.mean(l):.1f} ESN {100*(st(e[i].mean(0))==st(x[i].mean(0))).mean():.1f}',flush=True)
Da=dist(lc,np.arange(n))
def glob_(r):
    gg,V,U=model(r,60);b=np.interp(Da,K,gg).astype('f4')
    return U[tc]@V[fc,1:].T+V[fc,0]+np.interp(Df,K,gg)+dt+dp[:,None],F-(U[lc]@V[:,1:].T+V[:,0]+b),T-(V[lc,1:]@U.T+V[lc,:1]+b)
def zones(k):
    r=np.random.default_rng(2);c=X[r.choice(n,k,replace=False)]
    for _ in range(25):z=np.argmin(((X[:,None]-c[None])**2).sum(2),1);c=np.array([X[z==i].mean(0) if (z==i).any() else c[i] for i in range(k)])
    return z,c
def local(E,RF,RT,k,r,reg,rad=150,near=80):
    z,c=zones(k);E=E.copy();cost=0
    for i in range(k):
        t=np.where(z[tc]==i)[0];me=np.where(z==i)[0];dz=np.sqrt(((X[lc][:,None]-X[me][None,::7])**2).sum(2)).min(1);L=np.where(dz<=near)[0]
        inn=np.where(np.sqrt(((X[:,None]-X[me][None,::25])**2).sum(2)).min(1)<=rad)[0];cost+=len(inn)*r
        if len(t)==0 or len(L)<r+3:continue
        Y=RF[np.ix_(L,inn)];w=(wt(F[np.ix_(L,inn)])*(Da[np.ix_(L,inn)]<=rad+near)).astype('f4');U_,s,_=np.linalg.svd(Y*np.sqrt(w),full_matrices=False);A=(U_[:,:r]*np.sqrt(len(L))).astype('f4')
        for _ in range(4):P=solve(A,Y,w,reg);A=solve(P,Y.T,w.T,reg);A/=A.std(0)+1e-6
        P=solve(A,Y,w,reg)                              # tile side for the cells around
        p=np.isin(inn,lc);at={v:q for q,v in enumerate(inn)};l2=np.array([q for q in range(len(lc)) if lc[q] in at]);PL=P[[at[lc[q]] for q in l2]]
        Tt=np.unique(tc[t]);Up=solve(PL,RT[np.ix_(l2,Tt)],wt(T[np.ix_(l2,Tt)]),reg*10);u={v:q for q,v in enumerate(Tt)}
        fi=np.array([q for q in range(len(fc)) if fc[q] in at]);PF=P[[at[fc[q]] for q in fi]]
        for q in t:m=Df[q,fi]<=rad;E[q,fi[m]]+=PF[m]@Up[u[tc[q]]]
    return E,cost/n
if __name__=='__main__':
    for r in (32,64):
        E,RF,RT=glob_(r);show(f'{r} global patterns',E)
        if r==32:
            for k in (12,30):
                for rl in (2,4,8):
                    for reg in (.05,.5):
                        e,c=local(E,RF,RT,k,rl,reg);show(f'+ {k} zones, {rl} local (as {c+rl:.0f} global), {reg}',e)
