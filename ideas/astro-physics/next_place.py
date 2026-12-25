# In which order should the rest of a long list be searched after the first 8 places, and how good is the picture on the way?      WORK and PYTHONPATH as for list_changes.py   [number of control tiles, 8]
# Lists of 40. The 8 places and the weights as in place_weights_check.py (`far`); with more finished places the weights are worked out anew for all finished ones. Orders: chance, next = lowest expected error (sequential Bayesian quadrature),
# golden = the order of ideas/medical-imaging.md (5b, golden_order.py): next = the place that brings the control tiles closest to the average, weights not below 0; from the first place on, with the same control tiles.
# far = the place furthest from all finished ones. "nearest": no fit, each open place takes the times of its nearest finished one. Gaps: tiles shown as reachable that one place cannot reach.
import sys;from eulib import *
from list_changes_core import solve
from scipy.optimize import nnls
N=40;C=int(sys.argv[1]) if len(sys.argv)>1 else 8;sub=np.arange(0,len(la),41);q=xy[sub];buf=open(S+'all/tiles.bin','rb').read();stops=np.diff(np.frombuffer(buf,'<i4',len(la)+1,35166776))[sub];at=(8,12,16,24,32)
def parts(M,s,c):
    t=M@s;w=np.linalg.solve(M[np.ix_(c,c)],t[c]);return s@t-t[c]@w,w
def fit(A,y,ridge=.3):
    k=A.shape[1];s=y.std()+1;return nnls(np.vstack([A/s,np.eye(k)*ridge,np.full(k,100.)]),np.r_[y/s,np.full(k,ridge/k),100.])[0]
def golden(R,most,ridge=.3):
    y=R.mean(1);left=list(range(R.shape[1]));got=[];W=[]
    for _ in range(most):
        best=None
        for p in left:
            c=got+[p];w=fit(R[:,c],y);e=((R[:,c]@w-y)**2).sum()+ridge**2*((w-1/len(c))**2).sum()
            if best is None or e<best[0]:best=(e,p,w)
        got.append(best[1]);left.remove(best[1]);W.append(best[2])
    return got,W
def pick(M,s,c,fixed):
    b=parts(M,s,c)[0]
    for _ in range(3):
        old=b
        for i in range(fixed,len(c)):
            for o in range(len(s)):
                if o in c:continue
                n=c.copy();n[i]=o;x=parts(M,s,n)[0]
                if x<b:b=x;c=n
        if b==old:break
    return c
for d in 'ft':
    b,g=load(d,sub);val=b@W3;places=xy[L]
    for v in ('all','germany','benelux','berlin 100km'):
        inv=np.where(within(v,la[sub],lo[sub]))[0];cand=inv[stops[inv]>=4]
        if v=='all':cand=cand[(la[sub][cand]<57.8)&(la[sub][cand]>47)&(lo[sub][cand]>2)&(lo[sub][cand]<19)&~((la[sub][cand]>55.2)&(lo[sub][cand]>12.7))]
        res={};gap={}
        for seed in range(300,330):
            rng=np.random.default_rng(seed);I=np.sort(rng.choice(len(L),N,replace=False));ok=cand[~g[I][:,cand].any(0)];c=ok[spread(q[ok],C,rng)];P=places[I];s=np.ones(N)/N
            Z=b[I][:,c].transpose(1,2,0).reshape(-1,N).astype(float);D=np.linalg.norm(P[:,None]-P[None],axis=2);M=Z.T@Z/len(Z)+3600*(np.exp(-D/300)+10)
            late=np.argsort(-b.max(2)[I][:,c].mean(1))[:2];m=medoids(P,8,rng);first=pick(M,s,np.r_[late,[i for i in m if i not in late]][:8].astype(int),2)
            miss=g[I][:,inv];good=inv[~miss.any(0)];V=val[I][:,good];ex=step(V.mean(0))
            go,W=golden(np.einsum('tkp,k->tp',b[I][:,c].transpose(1,2,0).astype(float),np.array(W3,float)),24)
            for n in at[:4]:c_=np.array(go[:n]);res.setdefault(('golden',n),[]).append(100*np.mean(step(W[n-1]@V[c_])==ex));gap.setdefault(('golden',n),[]).append(100*np.mean(miss.any(0)&~miss[c_].any(0)))
            for name in ('chance','next','far'):
                o=list(first);rest=[i for i in rng.permutation(N) if i not in o]
                while len(o)<max(at):
                    k=0 if name=='chance' else int(np.argmin([parts(M,s,np.array(o+[r]))[0] for r in rest])) if name=='next' else int(np.argmax(D[rest][:,o].min(1)))
                    o.append(rest.pop(k))
                for n in at:
                    c_=np.array(o[:n]);res.setdefault((name,n),[]).append(100*np.mean(step(parts(M,s,c_)[1]@V[c_])==ex));gap.setdefault((name,n),[]).append(100*np.mean(miss.any(0)&~miss[c_].any(0)))
                    if name=='chance':w=np.bincount(D[:,c_].argmin(1),s,n);res.setdefault(('nearest',n),[]).append(100*np.mean(step(w@V[c_])==ex))
        print('from' if d=='f' else 'to',v,'|',' | '.join(f'{k}: '+' '.join(f'{np.mean(res[k,n]):.1f}' for n in at if (k,n) in res) for k in ('nearest','golden','chance','next','far')),'| worst list, golden/next: ',' '.join(f'{min(res["golden",n]):.1f}/{min(res["next",n]):.1f}' for n in at[:4]),'| gaps golden/next: ',' '.join('/'.join(f'{np.mean(gap[k,n]):.2f}' for k in ('golden','next')) for n in at[:4]),flush=True)
