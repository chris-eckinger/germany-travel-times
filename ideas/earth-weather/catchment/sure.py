# sure.py WORK : the border-stop estimate says per tile how sure it is of its colour. Is that promise kept?
import sys,os
src=open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])),'../border-stops/estimate.py')).read();src=src[:src.index("j=te[:240];Yw,Ow=Y,O")];exec(src)
from scipy.stats import norm
P,_=model2(32,50,2);idx=np.flatnonzero(te);keep=te
# spread learnt on other places: a second group plays the judged ones, the weights are learnt without both groups
te=np.zeros(len(keep),bool);te[np.flatnonzero(~keep&alive)[::5]]=True;alive0=alive;alive=alive&~keep;Q,_=model2(32,50,2);E=np.where(away[te],Q-Y[te],np.nan);E[~np.isfinite(E)]=np.nan
rel=E/Q;sd=1.4826*np.nanmedian(abs(rel-np.nanmedian(rel,0)),0);sd=np.clip(np.where(np.isfinite(sd),sd,np.nanmedian(sd)),.004,.3)   # one number per tile: usual error in % of the time
te=keep;alive=alive0;ok0=aw&np.isfinite(P)&np.isfinite(Yt);k=np.digitize(P,B);lo_=np.r_[0,B][k];hi=np.r_[B,9999][k]
for f in (1,1.3,1.6):
    s=np.maximum(P*sd*f,1.);p=norm.cdf((hi-P)/s)-norm.cdf((lo_-P)/s);good=k==np.digitize(Yt,B)
    print('spread x',f,'promised -> kept:',[(f'{a:.2f}',round(float(good[z].mean()),3),f'{z.sum()/ok0.sum():.0%}') for a,z in ((a,ok0&(p>=a)&(p<b)) for a,b in ((0,.5),(.5,.7),(.7,.8),(.8,.9),(.9,.95),(.95,.99),(.99,1.01)))])
s=np.maximum(P*sd*1.3,1.);p=norm.cdf((hi-P)/s)-norm.cdf((lo_-P)/s)
# whole picture: promise against truth
a=np.array([p[i][ok0[i]].mean() for i in range(len(P))]);b=np.array([good[i][ok0[i]].mean() for i in range(len(P))]);print('per picture: promised',np.quantile(a,[0,.1,.5]).round(3),'true',np.quantile(b,[0,.1,.5]).round(3),'correlation',np.corrcoef(a,b)[0,1].round(2),'the 6 worst: promised',a[np.argsort(b)[:6]].round(2),'true',np.sort(b)[:6].round(2))
# load region files, least sure first, until the promise for the whole country is 95 / 97 %
sz=np.bincount(treg,minlength=treg.max()+1)
for goal in (.95,.97,.98):
    for how in ('least sure first','nearest first'):
        N=[];G=[]
        for i in range(len(P)):
            z=np.isfinite(P[i])&np.isfinite(Yt[i])|~aw[i];pi=np.where(ok0[i],p[i],1.);gi=np.where(ok0[i],good[i],True);left=[r for r in np.unique(treg) if aw[i][treg==r].any()]
            hx=XY(ll[org[idx[i]],0],ll[org[idx[i]],1])[0];d={r:np.linalg.norm(xt[treg==r].mean(0)-hx) for r in left};q={r:(1-pi[treg==r]).sum() for r in left}
            left.sort(key=(lambda r:-q[r]) if how[0]=='l' else (lambda r:d[r]));n=0
            while pi.mean()<goal and left: r=left.pop(0);pi[treg==r]=1;gi=np.where(treg==r,True,gi);n+=1
            N.append(n);G.append(gi.mean())
        print(f'promise {goal:.0%}, {how}: files besides the own region, middle {np.median(N):.0f}, mean {np.mean(N):.1f}, most {max(N)}; truly right: mean {np.mean(G):.3f}, worst {min(G):.3f}, one in ten {np.quantile(G,.1):.3f}')
