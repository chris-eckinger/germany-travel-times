# Tiles that some places of a list of 25 cannot reach: do the 8 chosen places show them? A tile counts as unreachable if one of the 8 does not reach it. Draws 100 to 139. Run from the repository root, WORK and PYTHONPATH as for list_changes.py
from eulib import *
from list_changes_core import choose
src=open('ideas/astro-physics/place_weights_check.py').read();exec(src[src.index('def kernel'):src.index("for d in 'ft'")])
sub=np.arange(0,len(la),41);q=xy[sub];buf=open(S+'all/tiles.bin','rb').read();stops=np.diff(np.frombuffer(buf,'<i4',len(la)+1,35166776))[sub]
for d in 'ft':
    b,g=load(d,sub);places=xy[L]
    for v in ('all','germany','benelux','berlin 100km'):
        inv=np.where(within(v,la[sub],lo[sub]))[0];cand=inv[stops[inv]>=4]
        if v=='all':cand=cand[(la[sub][cand]<57.8)&(la[sub][cand]>47)&(lo[sub][cand]>2)&(lo[sub][cand]<19)&~((la[sub][cand]>55.2)&(lo[sub][cand]>12.7))]
        r={};part=[]
        for seed in range(100,140):
            rng=np.random.default_rng(seed);I=np.sort(rng.choice(len(L),25,replace=False));ok=cand[~g[I][:,cand].any(0)];c=ok[spread(q[ok],8,rng)];P=places[I];s=np.ones(25)/25
            Z=b[I][:,c].transpose(1,2,0).reshape(-1,25).astype(float);late=np.argsort(-b.max(2)[I][:,c].mean(1))[:2];G=g[I][:,inv];T=G.any(0);part.append(100*(T&~G.all(0)).mean())
            ch=choose(Z,s,rng,late,P);m=medoids(P,8,rng);f=np.r_[late,[i for i in m if i not in late]][:8].astype(int)
            for k,x in {'so far':ch,'new':kernel(Z,s,P,m)[0],'new, slowest two forced':kernel(Z,s,P,f,2)[0]}.items():r.setdefault(k,[]).append(100*(T!=G[x].any(0)).mean())
        print('from' if d=='f' else 'to',v,f'| only some places reach {np.mean(part):.2f}% of the tiles | shown as reachable by mistake:',' | '.join(f'{k} {np.mean(x):.2f} (worst {max(x):.2f})%' for k,x in r.items()),flush=True)
