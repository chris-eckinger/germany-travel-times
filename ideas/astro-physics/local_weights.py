# One set of weights for the whole view, or weights that change across it ("local bases")? 8 places stand for 49 (or 25), 8 or 16 control tiles.      WORK and PYTHONPATH as for list_changes.py
#   one: one set of weights     local R: at every control tile its own fit, in which control tiles count by exp(-distance/R km); a tile blends the fits of the control tiles by the same rule
#   rest R: one set of weights, then the error left at the control tiles is spread over their surroundings and taken off (kriging with range R; per part of the day, as the weights are fitted)
# Also: by how many steps the wrong tiles are wrong.
from eulib import *;from list_changes_core import solve,choose
sub=np.arange(0,len(la),41);q=xy[sub];buf=open(S+'all/tiles.bin','rb').read();stops=np.diff(np.frombuffer(buf,'<i4',len(la)+1,35166776))[sub]
def fit(Z,Y,c,share,places,row,lam=32):
    k=len(c);a=np.linalg.norm(places[:,None]-places[c][None],axis=2).argmin(1);w0=np.bincount(a,share,k);A=Z[:,c]*row[:,None];return w0+np.linalg.solve(A.T@A+np.eye(k)*(lam*k)**2,A.T@(row*(Y-Z[:,c]@w0)))
for d in 'ft':
    b,g=load(d,sub);val=b@W3;places=xy[L];n=len(L)
    for v in ('all','germany','benelux','berlin 100km'):
        inv=np.where(within(v,la[sub],lo[sub]))[0];cand=inv[stops[inv]>=4]
        if v=='all':cand=cand[(la[sub][cand]<57.8)&(la[sub][cand]>47)&(lo[sub][cand]>2)&(lo[sub][cand]<19)&~((la[sub][cand]>55.2)&(lo[sub][cand]>12.7))]
        for m in (8,16):
            res={};two=[]
            for seed in range(12):
                rng=np.random.default_rng(seed);I=np.sort(rng.choice(n,25,replace=False)) if seed%2 else np.arange(n);N=len(I);c=cand[spread(q[cand],3*m,rng)];useful=c[~g[I][:,c].all(0)][:m];clean=useful[~g[I][:,useful].any(0)]
                if len(clean)<4:continue
                Z=b[I][:,clean].transpose(1,2,0).reshape(-1,N).astype(float);late=g[I][:,useful].sum(1)*1e5+b.max(2)[I][:,useful].mean(1);share=np.ones(N)/N;Y=Z@share
                ch=choose(Z,share,rng,np.argsort(-late)[:2],places[I]);good=inv[~g[I][:,inv].any(0)];X=val[I[ch]][:,good];ex=val[I][:,good].mean(0);w=solve(Z,Y,ch,share,8,places[I])[1];es=w@X
                D=np.linalg.norm(q[good][:,None]-q[clean][None],axis=2);DC=np.linalg.norm(q[clean][:,None]-q[clean][None],axis=2)
                put=lambda name,e:res.setdefault(name,[]).append(100*np.mean(step(e)==step(ex)));put('one',es);far=np.abs(step(es)-step(ex));two.append(100*np.mean(far>1))
                left=(Y-Z[:,ch]@w).reshape(len(clean),3)@W3
                for R in (30,100,300):
                    W=np.array([fit(Z,Y,ch,share,places[I],np.repeat(np.exp(-DC[j]/R/2),3)) for j in range(len(clean))]);s=np.exp(-(D-D.min(1)[:,None])/R);s/=s.sum(1)[:,None];put(f'local {R}',((s@W).T*X).sum(0))
                    put(f'rest {R}',es+np.exp(-D/R)@np.linalg.solve(np.exp(-DC/R)+.1*np.eye(len(clean)),left))
            print('from' if d=='f' else 'to',v,m,'control tiles |',' | '.join(f'{k} {np.mean(x):.1f} ({min(x):.1f})' for k,x in res.items()),f'| wrong by two steps or more {np.mean(two):.3f}%',flush=True)
