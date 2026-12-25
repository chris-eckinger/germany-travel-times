# Check of the kernel weights (strength 60, 300 km, chosen in place_weights.py with draws 0 to 15) on fresh draws 100 to 139.  WORK and PYTHONPATH as for list_changes.py
#   python3 place_weights_check.py [list length] [far: the 2 slowest places are always among the 8, for both]
import sys
from eulib import *;from list_changes_core import solve,choose
N=int(sys.argv[1]) if len(sys.argv)>1 else 25;far='far' in sys.argv
sub=np.arange(0,len(la),41);q=xy[sub];buf=open(S+'all/tiles.bin','rb').read();stops=np.diff(np.frombuffer(buf,'<i4',len(la)+1,35166776))[sub]
def kernel(Z,s,P,c,fixed=0,move=True,lam=60,R=300):
    M=Z.T@Z/max(len(Z),1)+lam**2*(np.exp(-np.linalg.norm(P[:,None]-P[None],axis=2)/R)+10);t=M@s
    def one(c):
        w=np.linalg.solve(M[np.ix_(c,c)],t[c]);return s@t-t[c]@w,w
    b=one(c)
    for _ in range(3 if move else 0):
        old=b[0]
        for i in range(fixed,len(c)):
            for o in range(len(s)):
                if o in c:continue
                n=c.copy();n[i]=o;x=one(n)
                if x[0]<b[0]:b=x;c=n
        if b[0]==old:break
    return c,b[1]
for d in 'ft':
    b,g=load(d,sub);val=b@W3;places=xy[L]
    for v in ('all','germany','benelux','berlin 100km'):
        inv=np.where(within(v,la[sub],lo[sub]))[0];cand=inv[stops[inv]>=4]
        if v=='all':cand=cand[(la[sub][cand]<57.8)&(la[sub][cand]>47)&(lo[sub][cand]>2)&(lo[sub][cand]<19)&~((la[sub][cand]>55.2)&(lo[sub][cand]>12.7))]
        res={}
        for seed in range(100,140):
            rng=np.random.default_rng(seed);I=np.sort(rng.choice(len(L),N,replace=False));ok=cand[~g[I][:,cand].any(0)];c=ok[spread(q[ok],8,rng)];P=places[I];s=np.ones(N)/N
            Z=b[I][:,c].transpose(1,2,0).reshape(-1,N).astype(float);Y=Z@s;late=np.argsort(-b.max(2)[I][:,c].mean(1))[:2];good=inv[~g[I][:,inv].any(0)];V=val[I][:,good];ex=V.mean(0)
            ch=choose(Z,s,rng,late,P);ways={'now 8':(ch,solve(Z,Y,ch,s,8,P)[1]),'now places, new weights':kernel(Z,s,P,ch,move=False)}
            for k in (4,6,8,12):
                m=medoids(P,k,rng);m=np.r_[late,[i for i in m if i not in late]][:k].astype(int) if far else m;ways[f'new {k}']=kernel(Z,s,P,m,2*far)
                if k==8:ways['new 8, no control tiles']=kernel(Z[:0],s,P,m,2*far);ways['new places, now weights']=(ways['new 8'][0],solve(Z,Y,ways['new 8'][0],s,8,P)[1])
            for k,(c_,w_) in ways.items():es=w_@V[c_];res.setdefault(k,[]).append(100*np.mean(step(es)==step(ex)))
        a,z=np.array(res['now 8']),np.array(res['new 8']);print('from' if d=='f' else 'to',v,'|',' | '.join(f'{k} {np.mean(r):.1f} ({min(r):.1f})' for k,r in res.items()),f'| new better in {(z>a).sum()} of {len(a)}, wrong tiles {100*(1-(100-z).mean()/(100-a).mean()):.0f}% fewer',flush=True)
