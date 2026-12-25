# Which 8 of 25 places stand for the list, and with which weights?  8 control tiles far apart, 16 draws.   WORK and PYTHONPATH as for list_changes.py
#   now: nearest place + a fit that stays close to it (list_changes_core.py)      now, no minus: the same, places with a negative weight dropped to 0 and the rest fitted again
#   prune: positive weights only, start with all places, take out the one that costs least, down to 8 (nonnegative least squares on the control tiles; empirical quadrature)
#   kernel L R: Bayesian quadrature: the error of the weights is measured at the control tiles and, with strength L, by a covariance exp(-distance/R km) between places; best 8 by exchange
from eulib import *;from list_changes_core import solve,choose
from scipy.optimize import nnls
sub=np.arange(0,len(la),41);q=xy[sub];buf=open(S+'all/tiles.bin','rb').read();stops=np.diff(np.frombuffer(buf,'<i4',len(la)+1,35166776))[sub]
def kernel(Z,s,P,lam,R,c):
    D=np.linalg.norm(P[:,None]-P[None],axis=2);M=Z.T@Z/len(Z)+lam**2*(np.exp(-D/R)+10);t=M@s
    def one(c):
        w=np.linalg.solve(M[np.ix_(c,c)],t[c]);return s@t-t[c]@w,w
    b=one(c)
    for _ in range(3):
        old=b[0]
        for i in range(len(c)):
            for o in range(len(s)):
                if o in c:continue
                n=c.copy();n[i]=o;x=one(n)
                if x[0]<b[0]:b=x;c=n
        if b[0]==old:break
    return c,b[1]
def prune(Z,Y,k):
    big=np.vstack([Z,np.full(Z.shape[1],1e3)]);y=np.r_[Y,1e3];c=list(np.where(nnls(big,y)[0]>1e-9)[0])
    if len(c)<k:c=list(range(Z.shape[1]))
    while len(c)>k:
        e=[nnls(big[:,[j for j in c if j!=i]],y)[1] for i in c];c.pop(int(np.argmin(e)))
    return np.array(c),nnls(big[:,c],y)[0]
for d in 'ft':
    b,g=load(d,sub);val=b@W3;places=xy[L];n=len(L)
    for v in ('all','germany','benelux','berlin 100km'):
        inv=np.where(within(v,la[sub],lo[sub]))[0];cand=inv[stops[inv]>=4]
        if v=='all':cand=cand[(la[sub][cand]<57.8)&(la[sub][cand]>47)&(lo[sub][cand]>2)&(lo[sub][cand]<19)&~((la[sub][cand]>55.2)&(lo[sub][cand]>12.7))]
        res={};neg=0
        for seed in range(16):
            rng=np.random.default_rng(seed);I=np.sort(rng.choice(n,25,replace=False));ok=cand[~g[I][:,cand].any(0)];c=ok[spread(q[ok],8,rng)];P=places[I];s=np.ones(25)/25
            Z=b[I][:,c].transpose(1,2,0).reshape(-1,25).astype(float);Y=Z@s;late=b.max(2)[I][:,c].mean(1);good=inv[~g[I][:,inv].any(0)];V=val[I][:,good];ex=V.mean(0)
            ch=choose(Z,s,rng,np.argsort(-late)[:2],P);w=solve(Z,Y,ch,s,8,P)[1];neg+=(w<0).any();ways={'now':(ch,w)}
            c2=ch;w2=w
            while (w2<0).any():c2=c2[w2>0];w2=solve(Z,Y,c2,s,len(c2),P)[1]
            ways['now, no minus']=(c2,w2);ways['prune']=prune(Z,Y,8);m=medoids(P,8,rng)
            for lam in (10,30,60):
                for R in (100,300,1000):ways[f'kernel {lam} {R}']=kernel(Z,s,P,lam,R,m.copy())
            for k,(c_,w_) in ways.items():
                es=w_@V[c_];res.setdefault(k,[]).append((100*np.mean(step(es)==step(ex)),np.abs(es-ex).mean()))
        print('from' if d=='f' else 'to',v,f'(a minus in {neg} of 16) |',' | '.join(f'{k} {np.mean([x[0] for x in r]):.1f} ({min(x[0] for x in r):.1f})' for k,r in res.items()),flush=True)
