# 5b with the places and weights of 5d: the exact old sum + the estimated change, once with the choice of list_changes.py ("now"), once with the expected error from distance added ("new").      WORK and PYTHONPATH as for list_changes.py
# "aimed": the 6 free places are chosen after the change is known, for the change alone (they would have to be searched then).      Fresh draws 400 to 419, 49 cities, every 41st tile; the 2 slowest places always among the 8.
from eulib import *;from list_changes_core import solve,choose
sub=np.arange(0,len(la),41);q=xy[sub];buf=open(S+'all/tiles.bin','rb').read();stops=np.diff(np.frombuffer(buf,'<i4',len(la)+1,35166776))[sub]
def parts(M,s,c):
    t=M@s;w=np.linalg.solve(M[np.ix_(c,c)],t[c]);return s@t-t[c]@w,w
def pick(M,s,c,may):
    b=parts(M,s,c)[0]
    for _ in range(3):
        old=b
        for i in range(2,len(c)):
            for o in may:
                if o in c:continue
                n=c.copy();n[i]=o;x=parts(M,s,n)[0]
                if x<b:b=x;c=n
        if b==old:break
    return c
for d in 'ft':
    b,g=load(d,sub);val=b@W3;P=xy[L];n=len(L)
    for v in ('all','germany','benelux','berlin 100km'):
        inv=np.where(within(v,la[sub],lo[sub]))[0];cand=inv[(stops[inv]>=4)&~g[:,inv].any(0)];good=inv[~g[:,inv].any(0)];V=val[:,good];res={}
        if v=='all':cand=cand[(la[sub][cand]<57.8)&(la[sub][cand]>47)&(lo[sub][cand]>2)&(lo[sub][cand]<19)&~((la[sub][cand]>55.2)&(lo[sub][cand]>12.7))]
        for seed in range(400,420):
            rng=np.random.default_rng(seed);c=cand[spread(q[cand],8,rng)];Z=b[:,c].transpose(1,2,0).reshape(-1,n).astype(float);late=b.max(2)[:,c].mean(1);p=rng.permutation(n)
            M=Z.T@Z/len(Z)+3600*(np.exp(-np.linalg.norm(P[:,None]-P[None],axis=2)/300)+10)
            for kind in ('4 out','8 out','16 out','4 in','8 in','16 in'):
                m=int(kind.split()[0]);ch_=p[:m];old=np.ones(n);new=np.ones(n);(old if 'in' in kind else new)[ch_]=0
                have=np.where(old>0)[0];o=old/old.sum();s=np.zeros(n);s[ch_]=1/m;far=have[np.argsort(-late[have])[:2]];ex=step(new@V/new.sum());so=o[have]
                a=have[choose(Z[:,have],so,rng,np.searchsorted(have,far),P[have])];first=np.r_[far,[have[i] for i in medoids(P[have],8,rng) if have[i] not in far]][:8].astype(int);k=pick(M,o,first,have);aim=pick(M,s,first,have)
                sign=1 if 'in' in kind else -1;pic=lambda c,w:100*np.mean(step((old@V+sign*m*(w@V[c]))/new.sum())==ex)
                res.setdefault(kind,[]).append([pic(a,solve(Z,Z@s,a,s,8,P)[1]),pic(a,parts(M,s,a)[1]),pic(k,parts(M,s,k)[1]),pic(aim,parts(M,s,aim)[1])])
        print('from' if d=='f' else 'to',v,'| now / now places, new weights / new / aimed |',' | '.join(f'{k}: '+' '.join(f'{x:.1f}' for x in np.mean(r,0))+' (worst '+' '.join(f'{x:.1f}' for x in np.min(r,0))+')' for k,r in res.items()),flush=True)
