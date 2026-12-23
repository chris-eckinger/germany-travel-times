import numpy as np,pandas as pd
co=pd.read_pickle('co.pkl');N=len(co);cnt=np.load('cnt.npy');O=np.fromfile('orig',np.int32);M=[np.fromfile(k+'.out','<f4').reshape(-1,N) for k in('A_20260324','A_20260519','B_20270316','B_20270511')]
ch=(co.stop_lat.between(45.8,47.81)&co.stop_lon.between(5.95,10.5)).values;ok=ch&(cnt>=20).all(0);w=np.sqrt(cnt.mean(0));a=(M[0]+M[1])/2;use=ok&(a>30)&(a<300)&(np.max(M,0)<600)
B=[15,30,40,50,60,90,120,180,240,300,360];dg=lambda m:np.digitize(m,B);W=np.broadcast_to(w,a.shape)
def q(d,z=(.1,.5,.9)): o=np.argsort(d[use]);c=np.cumsum(W[use][o]);return [round(float(d[use][o][np.searchsorted(c,x*c[-1])]),1) for x in z]
for n,i,j in (('March - March, year',0,2),('May - May, year',1,3),('March - May 2026',0,1),('March - May 2027',2,3)):
    d=M[j]-M[i];s=(d*use*w).sum(0)/np.maximum((use*w).sum(0),1e-9);o=(d*use*W).sum(1)/(use*W).sum(1);print(n,'pairs 10/50/90%',q(d),'|d|>=5:',round(np.average(abs(d[use])>=5,weights=W[use]),3),'>=10',round(np.average(abs(d[use])>=10,weights=W[use]),3),'other colour step',round(np.average(dg(M[i])[use]!=dg(M[j])[use],weights=W[use]),3))
y=[M[2]-M[0],M[3]-M[1]];st=lambda d:np.where(use.sum(0)>20,(d*use).sum(0)/np.maximum(use.sum(0),1),np.nan);s1,s2=st(y[0]),st(y[1]);n1,n2=st(M[1]-M[0]),st(M[3]-M[2]);g=np.isfinite(s1+s2)
print('per place: do both dates tell the same change? r',np.corrcoef(s1[g],s2[g])[0,1].round(2));lo=lambda x,y:np.where(np.sign(x)==np.sign(y),np.sign(x)*np.minimum(abs(x),abs(y)),0);S=lo(s1,s2)
for t in(3,5,10): print(f'places at least {t} min better / worse in both comparisons',(S[g]<=-t).mean().round(3),(S[g]>=t).mean().round(3),'| one comparison only',(abs(s1[g])>=t).mean().round(3),'| within a year',(abs(n1[g])>=t).mean().round(3),(abs(n2[g])>=t).mean().round(3))
so=lambda d:(d*use*W).sum(1)/(use*W).sum(1)
for j in range(12): print(co.index[O[j]],[round(float(so(z)[j]),1) for z in(*y,M[1]-M[0],M[3]-M[2])],end='; ')
big=np.where(g&(cnt.mean(0)>150))[0]
print('\nbetter',[(co.index[i],round(float(s1[i])),round(float(s2[i]))) for i in big[np.argsort(S[big])[:14]]]);print('worse',[(co.index[i],round(float(s1[i])),round(float(s2[i]))) for i in big[np.argsort(-S[big])[:14]]]);np.save('S.npy',np.stack([S,s1,s2]))
