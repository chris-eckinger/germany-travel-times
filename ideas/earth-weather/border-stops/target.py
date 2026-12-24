# target.py WORK : after estimate.py. Which region files are worth loading once the rough map stands; lists of places
import sys
src=open(sys.argv[0].replace('target','estimate')).read()
src=src[:src.index("j=te[:240];Yw,Ow=Y,O")]
exec(src)
import json,os
from math import erf
pg=S+'/tick/site/docs/page/';rj=json.load(open(pg+'regions.json'));mb=[sum(os.path.getsize(pg+r[k]) for k in('file','walks') if k in r)/1e6 for r in rj['regions']]
te0=te.copy();Pt,_=model2(32,50,2);Yt,aw=Y[te0],away[te0]
# how uncertain each tile is: residuals of places left out in turn, learning places only
res=[];pool=np.flatnonzero(alive&~te0);alive0=alive.copy();allte=te0
for f in range(5):
    out=pool[f::5];te=np.zeros(len(alive),bool);te[out]=True;alive=alive0&~te0
    p,_=model2(32,50,2);r=p-Y[out];r[~away[out]]=np.nan;res.append(r)
te=te0;alive=alive0;res=np.concatenate(res);sd=np.sqrt(np.nanmean(np.clip(res,-60,60)**2,0));print('uncertainty per tile, minutes',np.nanquantile(sd,[.1,.5,.9]).round(1))
E1=np.r_[-1e9,B,1e9];cdf=np.vectorize(lambda x:.5*(1+erf(x/2**.5)))
g=np.digitize(Pt,B);lo_,hi_=E1[g],E1[g+1];pr=cdf((hi_-Pt)/sd)-cdf((lo_-Pt)/sd);gy=np.digitize(Yt,B);ok=(g==gy);v=aw&np.isfinite(Pt)&np.isfinite(Yt);print('promised',pr[v].mean().round(3),'kept',ok[v].mean().round(3))
R=np.unique(treg);R=[r for r in R if (treg==r).sum()>=200];mid={r:xt[treg==r].mean(0) for r in R};own=XY(ll[org[te0],0],ll[org[te0],1]);home=reg[org[te0]];print('regions',{int(r):round(mb[r],2) for r in R},'MB',sum(mb[r] for r in R))
def curve(kind):
    C=[];need=[]
    for i in range(len(Pt)):
        rs=[r for r in R if r!=home[i]];w={r:(v[i]&(treg==r)) for r in rs}
        key={'nearest first (today)':lambda r:np.hypot(*(mid[r]-own[i])),'most expected faults first':lambda r:-(1-pr[i][w[r]]).sum(),'most expected faults per MB first':lambda r:-(1-pr[i][w[r]]).sum()/mb[r],'perfect knowledge':lambda r:-(~ok[i][w[r]]).sum()/mb[r]}[kind]
        rs=sorted(rs,key=key);allv=np.isfinite(Yt[i])&(np.isfinite(Pt[i])|~aw[i]);n=allv.sum();bad=(allv&aw[i]&~ok[i]).sum();c=[1-bad/n];z=[0];ex=[(1-pr[i][v[i]]).sum()/n]
        for r in rs: bad-=(~ok[i][w[r]]).sum();c.append(1-bad/n);z.append(z[-1]+mb[r]);ex.append(ex[-1]-(1-pr[i][w[r]]).sum()/n)
        C.append(c[:12]);k=next(a for a,q in enumerate(c) if q>=.95);need.append((k,z[k])+tuple(next((c[a],z[a]) for a,q in enumerate(ex) if q<=lim or a==len(ex)-1) for lim in(.05,.03)))
    C=np.array(C);k=np.array([(a,b) for a,b,*_ in need]);print(f'{kind:36} right after 0..6 regions',C.mean(0)[:7].round(3),'| to reach 95%: regions mean',k[:,0].mean().round(1),'most',int(k[:,0].max()),'MB mean',k[:,1].mean().round(2))
    if 'expected' in kind:
        for j,lim in((2,.05),(3,.03)): q=np.array([a[j] for a in need]);print(f'      stop when promised {1-lim:.0%}: kept mean {q[:,0].mean():.3f} worst {q[:,0].min():.3f}, MB mean {q[:,1].mean():.2f} most {q[:,1].max():.1f}')
for k in('nearest first (today)','most expected faults first','most expected faults per MB first','perfect knowledge'): curve(k)
print('simple rule: the n nearest far regions exact, the rest estimated')
tot=[];under=Yt<360
for n in range(0,7):
    a=[];z=[];u=[]
    for i in range(len(Pt)):
        rs=sorted([r for r in R if r!=home[i]],key=lambda r:np.hypot(*(mid[r]-own[i])));ex=np.isin(treg,rs[:n])|~aw[i];f=np.isfinite(Yt[i])&np.isfinite(Pt[i]);a.append((ok[i]|ex)[f].mean());z.append(sum(mb[r] for r in rs[:n]));q=f&under[i]
        if q.sum()>200: u.append((ok[i]|ex)[q].mean())
    a=np.array(a);print(n,'right mean',a.mean().round(3),'one in ten below',np.quantile(a,.1).round(3),'worst',a.min().round(3),'places at 95% or more',(a>=.95).mean().round(2),'| under 6 h',np.mean(u).round(3),'| MB',np.mean(z).round(2),'of',np.mean([sum(mb[r] for r in R if r!=home[i]) for i in range(len(Pt))]).round(2))
w=np.argsort([ok[i][v[i]].mean() for i in range(len(Pt))])[:3];print('worst places',[(ll[org[te0][i]].round(2).tolist(),int(home[i]),float(ok[i][v[i]].mean().round(2)),float(np.nanmean((Pt-Yt)[i][v[i]]).round(1))) for i in w])
print('lists: average over places; own regions exact, everything else estimated')
rng=np.random.default_rng(5);full=np.where(aw,Pt,Yt)
for size in (4,8,20,49):
    c=[];t=[];rk=[]
    for _ in range(60 if size<49 else 10):
        l=rng.choice(len(Pt),size,replace=False);e=full[l].mean(0);y=Yt[l].mean(0);f=np.isfinite(e+y);c.append((np.digitize(e,B)==np.digitize(y,B))[f].mean());t.append(np.quantile(np.abs(e-y)[f],.99))
        y0=np.where(f,y,9e9);e0=np.where(f,e,9e9);rk.append(y0[np.argmin(e0)]-y0.min())
    print(size,'right mean',np.mean(c).round(3),'worst list',np.min(c).round(3),'99% of tiles within min',np.mean(t).round(1),'| best tile named by the estimate is behind the true best by min: middle',np.median(rk).round(1),'nine in ten',np.quantile(rk,.9).round(1))
