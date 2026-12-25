# Which 8 tiles should be the control tiles? Lists of 25 of the 49 cities, 8 places stand for the list.     WORK and PYTHONPATH as for list_changes.py
#   random      spread: far apart from each other (as in ideas/earth-weather)      straight: greedy, the tile whose distances to the 25 places are worst explained by the tiles chosen so far (nothing to be searched)
#   maps: the same with stored maps of the 24 cities outside the list      list: the same with the exact maps of the list itself (not possible in the page; shows what a perfect guide would give)
# Greedy choice = pivoted Gram-Schmidt on the values with the mean over the places taken off, as only differences between places matter for the weights.
from eulib import *;from list_changes_core import solve,choose
sub=np.arange(0,len(la),41);q=xy[sub];buf=open(S+'all/tiles.bin','rb').read();stops=np.diff(np.frombuffer(buf,'<i4',len(la)+1,35166776))[sub]
def greedy(F,m):
    R=F-F.mean(1)[:,None];c=[]
    for _ in range(m):
        e=(R**2).sum(1);e[c]=-1;i=int(e.argmax());c.append(i);u=R[i]/np.sqrt((R[i]**2).sum()+1e-9);R=R-np.outer(R@u,u)
    return np.array(c)
for d in 'ft':
    b,g=load(d,sub);val=b@W3;places=xy[L];n=len(L)
    for v in ('all','germany','benelux','berlin 100km'):
        inv=np.where(within(v,la[sub],lo[sub]))[0];cand=inv[stops[inv]>=4]
        if v=='all':cand=cand[(la[sub][cand]<57.8)&(la[sub][cand]>47)&(lo[sub][cand]>2)&(lo[sub][cand]<19)&~((la[sub][cand]>55.2)&(lo[sub][cand]>12.7))]
        res={}
        for seed in range(16):
            rng=np.random.default_rng(seed);I=np.sort(rng.choice(n,25,replace=False));O=np.setdiff1d(np.arange(n),I);some=cand[rng.choice(len(cand),min(3000,len(cand)),replace=False)];ok=some[~g[:,some].any(0)];km=np.linalg.norm(q[ok][:,None]-places[I][None],axis=2)
            pick={'random':ok[:8],'spread':ok[spread(q[ok],8,rng)],'straight':ok[greedy(km,8)],'maps':ok[greedy(val[O][:,ok].T,8)],'list':ok[greedy(val[I][:,ok].T,8)]}
            good=inv[~g[I][:,inv].any(0)];ex=val[I][:,good].mean(0);share=np.ones(25)/25
            for k,c in pick.items():
                Z=b[I][:,c].transpose(1,2,0).reshape(-1,25).astype(float);late=b.max(2)[I][:,c].mean(1);ch=choose(Z,share,np.random.default_rng(seed),np.argsort(-late)[:2],places[I]);es=solve(Z,Z@share,ch,share,8,places[I])[1]@val[I[ch]][:,good];res.setdefault(k,[]).append((100*np.mean(step(es)==step(ex)),np.abs(es-ex).mean()))
        print('from' if d=='f' else 'to',v,' | '.join(f'{k} {np.mean([x[0] for x in r]):.1f}% (worst {min(x[0] for x in r):.1f}, {np.mean([x[1] for x in r]):.1f} min)' for k,r in res.items()),flush=True)
