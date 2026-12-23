import numpy as np, json
T=np.array(json.load(open('tiles.json')));P=json.load(open('places.json'));t=np.stack([np.fromfile(f't{i}.bin',np.uint16) for i in range(len(P))]).astype(float)
la,lo=np.radians(T[:,0]),np.radians(T[:,1]);pl=np.radians(np.array([[a,b] for _,a,b in P]))
d=np.stack([2*6371*np.arcsin(np.sqrt(np.sin((la-a)/2)**2+np.cos(a)*np.cos(la)*np.sin((lo-b)/2)**2)) for a,b in pl])
print('no way',(t>1400).mean(), 'max',t.max()); t[t>1400]=np.nan
de=(T[:,0]>47.3)&(T[:,1]>5.9)&(T[:,1]<15.05); w=T[:,2]
e=np.geomspace(3,900,40);mid=np.sqrt(e[1:]*e[:-1]);use=np.isfinite(t)&(d>3)
weight=np.broadcast_to(w,t.shape)
def wmed(x,ww): o=np.argsort(x);c=np.cumsum(ww[o]);return x[o][np.searchsorted(c,c[-1]/2)]
curve=np.array([wmed(t[k],weight[k]+.01) if (k:=use&(d>=a)&(d<b)).sum()>50 else np.nan for a,b in zip(e[:-1],e[1:])]);ok=np.isfinite(curve)
print('normal minutes at km',{int(k):int(np.interp(np.log(k),np.log(mid[ok]),curve[ok])) for k in (5,10,20,50,100,200,400,600)})
n=np.interp(np.log(np.maximum(d,1)),np.log(mid[ok]),curve[ok]);r=t-n;far=use&(d>15);L=np.where(far,np.log(t/n),np.nan)
def split(X):
    X=X.copy();p=np.zeros(X.shape[0]);s=np.zeros(X.shape[1])
    for _ in range(8): p=np.nanmean(X-s,axis=1);s=np.nanmean(X-p[:,None],axis=0);s=np.nan_to_num(s-np.nanmean(s))
    return p,s,X-p[:,None]-s
for name,X in (('minutes',np.where(far,r,np.nan)),('ratio(log)',L)):
    p,s,q=split(X);tot=np.nanvar(X);print(name,'spread',np.nanstd(X).round(3),'after place',np.nanstd(X-p[:,None]).round(3),'after tile',np.nanstd(X-s).round(3),'after both',np.nanstd(q).round(3))
    a,b=np.arange(0,48,2),np.arange(1,48,2);_,s1,_=split(X[a]);_,s2,_=split(X[b]);print('  tile term from two different halves of the places: r=',np.corrcoef(s1,s2)[0,1].round(3),'difference typ.',np.std(s1-s2).round(3))
    for m in (5,10): _,s1,_=split(X[a[:m]]);print('  from',m,'places against the other 24: r=',np.corrcoef(s1,s2)[0,1].round(3))
np.savez('left.npz',T=T,d=d,t=t,n=n,L=L,r=r)
p,s,q=split(L);np.save('tile.npy',s);o=np.argsort(p)
print('places, factor on normal:',[(P[i][0],round(float(np.exp(p[i])),2)) for i in range(8)])
wn=w>200;idx=np.where(wn)[0];o=idx[np.argsort(s[idx])]
print('best',[(T[i][0],T[i][1],int(T[i][2]),round(float(np.exp(s[i])),2)) for i in o[:300:30]]);print('worst',[(T[i][0],T[i][1],int(T[i][2]),round(float(np.exp(s[i])),2)) for i in o[-1:-600:-60]])
print('spread of tile factor, 10..90% of residents',[round(float(np.exp(np.interp(z*w.sum(),np.cumsum(w[np.argsort(s)]),np.sort(s)))),2) for z in (.05,.1,.25,.5,.75,.9,.95)])
