# does a range tell more than the mean? 24 places x 4 kinds of day x 16 hours of leaving (6..21)
import numpy as np, json, warnings; warnings.simplefilter('ignore')
T=np.array(json.load(open('tiles.json')));P=json.load(open('hplaces.json'));N=len(T);w=T[:,2]
assert len(P)==96 and [p[3] for p in P[:4]]==['weekday','friday','saturday','sunday']
raw0=np.fromfile('h0.bin',np.uint16);assert raw0.size==16*N;u,c=np.unique(raw0,return_counts=True);print('largest values',list(zip(u[-4:],c[-4:])))
R=[];never=[]
for k in range(24):
    X=np.stack([np.fromfile(f'h{4*k+j}.bin',np.uint16).reshape(N,16) for j in range(4)]).astype(np.float32)
    X[X>=1440]=np.nan
    miss=np.isnan(X).mean(axis=2)            # share of hours without a way, per kind of day
    wd=X[0];m=np.nanmean(wd,1)
    full=(miss==0).all(0)
    week=np.concatenate([X[0]]*4+[X[1],X[2],X[3]],1)   # a week: four weekdays, Friday, Saturday, Sunday
    lo,hi=np.nanpercentile(week,[10,90],axis=1);dl,dh=np.nanpercentile(wd,[10,90],axis=1)
    dm=np.nanmean(X,2)
    R.append(np.stack([m,lo,hi,dl,dh,dm[1],dm[2],dm[3],np.nanmean(week,1),full,np.nanmin(wd,1),np.nanmax(wd,1)]));never.append(miss)
R=np.stack(R);M=np.stack(never);np.save('range.npy',R)
W=np.broadcast_to(w,(24,N));ok=(R[:,9]>0)&(R[:,0]>30)&(W>0)
def q(x,p,mask):
    a=x[mask];b=W[mask];o=np.argsort(a);c=np.cumsum(b[o]);return [round(float(a[o][np.searchsorted(c,z*c[-1])]),1) for z in p]
print('share of residents with a way in all hours of all days',round(float((W*(R[:,9]>0)).sum()/W.sum()),4),' any hour missing per day kind',[round(float((W*(M[:,j]>0)).sum()/W.sum()),4) for j in range(4)])
rng=R[:,2]-R[:,1];day=R[:,4]-R[:,3];mean=R[:,8]
print('trip | residents share | range over the week 10/50/90% | within one weekday | Sunday minus weekday')
for a,b in ((30,60),(60,120),(120,240),(240,360),(360,1000)):
    k=ok&(mean>=a)&(mean<b);print(a,b,round(float(W[k].sum()/W[ok].sum()),3),q(rng,(.1,.5,.9),k),q(day,(.1,.5,.9),k),q(R[:,7]-R[:,0],(.1,.5,.9),k))
# how much of the range is known from the mean alone?
lr,lm=np.log(rng[ok]+1),np.log(mean[ok]);e=np.quantile(lm,np.linspace(0,1,41));b=np.clip(np.digitize(lm,e)-1,0,39);mu=np.array([lr[b==i].mean() for i in range(40)]);print('range explained by the mean alone R2',round(1-((lr-mu[b])**2).mean()/lr.var(),3))
# is it a property of the tile, as the leftover was?
L=np.full(rng.shape,np.nan);L[ok]=lr-mu[b];s1,s2=np.nanmean(L[::2],0),np.nanmean(L[1::2],0);g=np.isfinite(s1+s2);print('tile part, two halves of places r=',round(float(np.corrcoef(s1[g],s2[g])[0,1]),3),'| share of leftover',round(1-float(np.nanvar(L-np.nanmean(L,0))/np.nanvar(L)),3))
# within a day or between kinds of day?
print('week mean vs weekday mean, minutes 50/90/99%',q(np.abs(mean-R[:,0]),(.5,.9,.99),ok),' Sunday',q(R[:,7]-R[:,0],(.05,.5,.95),ok),'Saturday',q(R[:,6]-R[:,0],(.05,.5,.95),ok),'Friday',q(R[:,5]-R[:,0],(.05,.5,.95),ok))
# same mean, different range: named tiles near each other in mean from Frankfurt
F=0;k=np.where(ok[F]&(np.abs(mean[F]-180)<4)&(w>1500))[0];o=k[np.argsort(rng[F][k])];print('Frankfurt, 3 h on average: narrow',[(round(T[i][0],3),round(T[i][1],3),int(w[i]),R[F,1,i].round(),R[F,2,i].round()) for i in o[:5]],'wide',[(round(T[i][0],3),round(T[i][1],3),int(w[i]),R[F,1,i].round(),R[F,2,i].round()) for i in o[-5:]],len(k))
