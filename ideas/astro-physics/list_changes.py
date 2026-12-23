# A long list changes, several countries: how right is the picture before the changed places are searched?
#   WORK=<folder> PYTHONPATH=<ideas/earth-weather/regions of claude/ideas-earth-weather> python3 list_changes.py      WORK holds eu49, eunames, eula.npy, eulo.npy and eu/ (places.py, bands.c there)
# 8 of the places stand for the list (2 of them remote), chosen at 8 control tiles in the view, before the change. Every 41st tile. Compared with the exact values of the changed list:
#   weights: the same 8 with new weights      sum: the exact sum of the old list is known, and only the changed places are estimated from the 8      old: the picture of the old list left as it is
import sys;from eulib import *;from scipy.optimize import nnls
sub=np.arange(0,len(la),41);q=xy[sub];out={}
import struct
buf=open(S+'all/tiles.bin','rb').read();of=np.frombuffer(buf,'<i4',len(la)+1,35166776);stops=np.diff(of)[sub]
def solve(Z,Y,c,share,k,places,lam=32):                 # their estimator: the weight of each place goes to its nearest representative, then a fit that stays close to it
    a=np.linalg.norm(places[:,None]-places[c][None],axis=2).argmin(1);w0=np.bincount(a,share,k);A=Z[:,c];R=np.eye(k)*(lam*k)**2
    K=np.linalg.solve(A.T@A+R,A.T);w=w0+K@(Y-A@w0);e=(Y-A@w)/(1-np.einsum('ij,ji->i',A,K));return np.sqrt((e**2).mean()),w
def choose(Z,share,rng,forced,places,k=8):
    Y=Z@share;c=np.r_[forced,[i for i in medoids(places,k,rng) if i not in forced]][:k].astype(int);b=solve(Z,Y,c,share,k,places)
    for _ in range(2):
        for i in range(len(forced),k):
            for o in np.where(share>0)[0]:
                if o in c:continue
                t=c.copy();t[i]=o;x=solve(Z,Y,t,share,k,places)
                if x[0]<b[0]:b=x;c=t
    return c
for d in 'ft':
    b,g=load(d,sub);val=b@W3;places=xy[L];n=len(L)
    for v in ('all','germany','benelux','berlin 100km'):
        inv=np.where(within(v,la[sub],lo[sub]))[0];cand=inv[stops[inv]>=4]
        if v=='all':cand=cand[(la[sub][cand]<57.8)&(la[sub][cand]>47)&(lo[sub][cand]>2)&(lo[sub][cand]<19)&~((la[sub][cand]>55.2)&(lo[sub][cand]>12.7))]
        for seed in range(8):
            rng=np.random.default_rng(seed);c=cand[spread(q[cand],16,rng)];useful=c[~g[:,c].all(0)][:8];clean=useful[~g[:,useful].any(0)]
            if len(clean)<4:continue
            Z=b[:,clean].transpose(1,2,0).reshape(-1,n).astype(float);late=g[:,useful].sum(1)*1e5+b.max(2)[:,useful].mean(1);p=rng.permutation(n)
            for kind in ('1 taken out','4 taken out','8 taken out','16 taken out','8 count double','1 added','4 added','8 added','16 added'):
                m=int(kind.split()[0]);m_=p[:m];old=np.ones(n);new=np.ones(n)
                if 'added' in kind:old[m_]=0
                elif 'double' in kind:new[m_]=2
                else:new[m_]=0
                have=np.where(old>0)[0];o=old/old.sum();w=new/new.sum();far=have[np.argsort(-late[have])[:2]]
                ch=have[choose(Z[:,have],o[have],rng,np.searchsorted(have,far),places[have])]
                good=inv[~g[:,inv].any(0)];ex=w@val[:,good];X=val[ch][:,good]
                a=solve(Z,Z@w,ch,w,8,places)[1]@X;change=np.abs(new-old);s=change/change.sum();part=solve(Z,Z@s,ch,s,8,places)[1]@X
                e=(old.sum()*(o@val[:,good])+np.sign((new-old).sum())*change.sum()*part)/new.sum()
                out.setdefault((d,v,kind),[]).append([100*np.mean(step(x)==step(ex)) for x in (a,e,o@val[:,good])]+[np.abs(a-ex).mean(),np.abs(e-ex).mean()])
for (d,v,kind),x in out.items():
    x=np.array(x);print(f"{'from' if d=='f' else 'to'} | {v} | {kind} | weights {x[:,0].mean():.1f} ({x[:,0].min():.1f}) | sum {x[:,1].mean():.1f} ({x[:,1].min():.1f}) | old {x[:,2].mean():.1f} ({x[:,2].min():.1f}) | minutes off {x[:,3].mean():.1f} / {x[:,4].mean():.1f}")
