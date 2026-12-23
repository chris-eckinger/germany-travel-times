# As doubt.py, simplest measure only (minutes to the nearest colour step), but the limit has to hold for single lists: at most 1 list in 10 may have more than 1% wrong among its "sure" tiles.
# Calibration on 20 lists: each list has a smallest distance beyond which at most 1% are wrong; the 2nd largest of these 20 is the limit ((20+1)*0.1 = 2, conformal rule). Tried on 20 other lists. All lists are drawn from the same 49 cities.
from eulib import *
from list_changes_core import solve,choose
sub=np.arange(0,len(la),41);q=xy[sub];buf=open(S+'all/tiles.bin','rb').read();stops=np.diff(np.frombuffer(buf,'<i4',len(la)+1,35166776))[sub]
grid=np.r_[np.arange(0,20,.5),np.arange(20,61,2)]
for d in 'ft':
    b,g=load(d,sub);val=b@W3;places=xy[L]
    for v in ('all','germany','benelux','berlin 100km'):
        inv=np.where(within(v,la[sub],lo[sub]))[0];cand=inv[stops[inv]>=4]
        if v=='all':cand=cand[(la[sub][cand]<57.8)&(la[sub][cand]>47)&(lo[sub][cand]>2)&(lo[sub][cand]<19)&~((la[sub][cand]>55.2)&(lo[sub][cand]>12.7))]
        W=[];K=[];worst=0
        for seed in range(200,240):
            rng=np.random.default_rng(seed);I=np.sort(rng.choice(len(L),25,replace=False));ok=cand[~g[I][:,cand].any(0)];c=ok[spread(q[ok],8,rng)];s=np.ones(25)/25
            Z=b[I][:,c].transpose(1,2,0).reshape(-1,25).astype(float);late=b.max(2)[I][:,c].mean(1);ch=choose(Z,s,rng,np.argsort(-late)[:2],places[I]);good=inv[~g[I][:,inv].any(0)];V=val[I][:,good]
            es=solve(Z,Z@s,ch,s,8,places[I])[1]@V[ch];ex=V.mean(0);e=np.abs(es[:,None]-B[None]).min(1);wr=step(es)!=step(ex);worst=max(worst,np.abs(step(es)-step(ex)).max())
            W.append([wr[e>=x].mean() if (e>=x).any() else 0 for x in grid]);K.append([(e>=x).mean() for x in grid])
        W=np.array(W);K=np.array(K);need=np.array([(np.where(w>.01)[0].max()+1 if (w>.01).any() else 0) for w in W]).clip(max=len(grid)-1)
        t=np.sort(need[:20])[-2];m=np.where(W[:20].mean(0)<=.01)[0][0];out=lambda t:f'{grid[t]:.1f} min, {100*K[20:,t].mean():.0f}% sure, {(W[20:,t]>.01).sum()} of 20 lists over 1%, worst {100*W[20:,t].max():.1f}%'
        print('from' if d=='f' else 'to',v,f'| wrong at first {100*W[20:,0].mean():.1f}%, most steps off {worst} | limit for the average: {out(m)} | limit for single lists: {out(t)}',flush=True)
