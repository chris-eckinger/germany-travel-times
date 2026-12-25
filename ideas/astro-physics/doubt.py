# Which tiles of a quick picture may have the wrong colour, told before the exact values are there?      WORK and PYTHONPATH as for list_changes.py
# The quick picture: 8 places stand for a list, weights from 8 control tiles in the view. Doubt of a tile = expected error / distance to the nearest colour step. Four guesses of the expected error:
#   distance: the same everywhere      value: grows with the travel time      choices: spread of the picture over 8 weightings that each leave out one control tile      places: spread of the 8 places' own values, weighted
# Calibrated (as risk-controlling sets do): the limit of doubt comes from OTHER lists of 25 places, so that at most 1% of the tiles called sure are wrong there; then it is tried on this list.
import sys;from eulib import *
from list_changes_core import solve,choose
sub=np.arange(0,len(la),41);q=xy[sub];buf=open(S+'all/tiles.bin','rb').read();stops=np.diff(np.frombuffer(buf,'<i4',len(la)+1,35166776))[sub];names_=('distance','value','choices','places')
edge=lambda v:np.abs(v[:,None]-B[None]).min(1)
for d in 'ft':
    b,g=load(d,sub);val=b@W3;places=xy[L];n=len(L)
    for v in ('all','germany','benelux','berlin 100km'):
        inv=np.where(within(v,la[sub],lo[sub]))[0];cand=inv[stops[inv]>=4]
        if v=='all':cand=cand[(la[sub][cand]<57.8)&(la[sub][cand]>47)&(lo[sub][cand]>2)&(lo[sub][cand]<19)&~((la[sub][cand]>55.2)&(lo[sub][cand]>12.7))]
        runs=[]
        for seed in range(12):
            rng=np.random.default_rng(seed);I=np.sort(rng.choice(n,25,replace=False));c=cand[spread(q[cand],16,rng)];useful=c[~g[I][:,c].all(0)][:8];clean=useful[~g[I][:,useful].any(0)]
            if len(clean)<4:continue
            Z=b[I][:,clean].transpose(1,2,0).reshape(-1,25).astype(float);late=g[I][:,useful].sum(1)*1e5+b.max(2)[I][:,useful].mean(1);share=np.ones(25)/25
            ch=choose(Z,share,rng,np.argsort(-late)[:2],places[I]);good=inv[~g[I][:,inv].any(0)];X=val[I[ch]][:,good];w=solve(Z,Z@share,ch,share,8,places[I])[1];es=w@X;ex=val[I][:,good].mean(0)
            other=np.array([solve(Z[np.arange(len(Z))//3!=j],Z[np.arange(len(Z))//3!=j]@share,ch,share,8,places[I])[1] for j in range(len(clean))])@X
            err=[np.ones(len(es)),es,other.std(0)+.5,np.sqrt(np.maximum(w@(X-es)**2,0))+1];runs.append((step(es)!=step(ex),[e/(edge(es)+1e-6) for e in err]))
        line=[]
        for k,name in enumerate(names_):
            caught=np.mean([wr[np.argsort(-D[k])[:len(wr)//10]].sum()/max(1,wr.sum()) for wr,D in runs]);sure=[];wrong=[]
            for i,(wr,D) in enumerate(runs):
                dd=np.concatenate([x[1][k] for j,x in enumerate(runs) if j!=i]);ww=np.concatenate([x[0] for j,x in enumerate(runs) if j!=i]);o=np.argsort(dd);r=np.cumsum(ww[o])/np.arange(1,len(o)+1);ok=np.where(r<=.01)[0];limit=dd[o][ok[-1]] if len(ok) else 0
                s=D[k]<=limit;sure.append(s.mean());wrong.append(wr[s].mean() if s.any() else 0)
            line.append(f"{name}: tenth catches {100*caught:.0f}%, sure {100*np.mean(sure):.0f}% with {100*np.mean(wrong):.1f}% wrong (worst {100*max(wrong):.1f})")
        print('from' if d=='f' else 'to',v,f"wrong {100*np.mean([x[0].mean() for x in runs]):.1f}% |",' | '.join(line),flush=True)
