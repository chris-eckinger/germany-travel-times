# regions.py WORK : is it the shape of the country? (made-up times without a direction, on the same pairs) and the quickest direction by region, from pairs whose middle lies there; draws fast-direction.png
import sys,numpy as np,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
S=sys.argv[1];z=np.load(S+'/obs/fast.npz');m=np.load(S+'/upd/four/rep/m.npz',allow_pickle=True);nA=int(m['nA']);ll=m['ll'][:nA].astype(float);xy=np.c_[ll[:,1]*71.5,ll[:,0]*110.57];rng=np.random.default_rng(5)
g=np.r_[z['R'],z['G']];T=np.c_[z['TR'],z['TG']];o=z['o'];d=xy[g][None]-xy[o][:,None];D=np.hypot(d[...,0],d[...,1]);A=np.arctan2(d[...,1],d[...,0]);M=(xy[g][None]+xy[o][:,None])/2
from scipy.spatial import cKDTree
w=np.load(S+'/obs/whose.npz');k=rng.choice(len(w['la']),120000,False);tr=cKDTree(np.c_[w['lo'][k]*71.5,w['la'][k]*110.57]);inside=np.ones(D.shape,bool)# the straight line stays inside the country
for f in np.linspace(.1,.9,17): inside&=tr.query((xy[o][:,None]*(1-f)+xy[g][None]*f).reshape(-1,2),workers=4)[0].reshape(D.shape)<12
print('pairs whose line stays inside',inside.mean().round(2));T[~inside]=np.nan
def left(T,ok):
    i,j=np.nonzero(ok);b=(D[ok]//15).astype(int);Z=np.c_[np.log(T[ok]),np.cos(2*A[ok]),np.sin(2*A[ok])];Z-=Z.mean(0);n=[np.maximum(np.bincount(k),1) for k in (b,i,j)]
    for _ in range(60):
        for k,c in zip((b,i,j),n): Z=Z-np.array([(np.bincount(k,Z[:,s])/c)[k] for s in range(3)]).T
    return Z,i
def turn(Z): c=np.linalg.lstsq(Z[:,1:],Z[:,0],rcond=None)[0];return np.expm1(2*np.hypot(*c)),(90-(np.degrees(np.arctan2(c[1],c[0]))/2+90))%180
ok=np.isfinite(T)&(T<1000)&(D>150)&(D<600);print('all, 150 to 600 km: %.1f%% towards %.0f°'%((lambda x:(100*x[0],x[1]))(turn(left(T,ok)[0]))))

for a,b in ((40,150),(150,300),(300,600)): x=turn(left(T,np.isfinite(T)&(T<1000)&(D>a)&(D<b))[0]);print(f'{a} to {b} km: {x[0]:.1%} towards {x[1]:.0f}°')
Z,i=left(T,ok);be=(90-np.degrees(A[ok]))%180;L=np.log(T[ok]);dd=D[ok];mid=np.exp(np.median(L[(dd>280)&(dd<320)]));print('usual at 300 km %.0f min; by bearing'%mid,{float(k*22.5):round(float(mid*np.expm1(Z[(((be+11.25)%180)//22.5)==k,0].mean())),1) for k in range(8)})
for n,q in (('west of 10°E',M[...,0]<715),('east of 10°E',M[...,0]>=715),('middle of the country only',(M[...,1]>49.7*110.57)&(M[...,1]<52.7*110.57))): x=turn(left(T,ok&q)[0]);print(f'{n}: {x[0]:.1%} towards {x[1]:.0f}°')
base=40*np.maximum(D,1)**.42;u=rng.normal(0,.12,(len(o),1));v=rng.normal(0,.12,(1,len(g)));print('made-up times, no direction: %.2f%%'%(100*turn(left(base*np.exp(u+v+rng.normal(0,.08,D.shape)),ok)[0])[0]))
cx=np.array([[x,y] for y in np.arange(47.9,54.9,1.15)*110.57 for x in np.arange(7.2,14.6,1.6)*71.5]);res=[]
for c in cx:
    q=np.isfinite(T)&(T<1000)&(D>100)&(D<350)&(np.hypot(*(M-c).transpose(2,0,1))<75)
    if q.sum()<2000: continue
    Z,i=left(T,q);s,f=turn(Z);bs=[]
    for _ in range(100): ww=np.sqrt(np.bincount(rng.integers(0,i.max()+1,i.max()+1),minlength=i.max()+1)[i]);bs.append(turn(Z*ww[:,None]))
    bs=np.array(bs);df=abs((bs[:,1]-f+90)%180-90);res.append((*c,s,f,np.quantile(df,.9),q.sum()))
res=np.array(res);good=res[:,4]<30
for r in res: print(f'{r[1]/110.57:.1f}N {r[0]/71.5:.1f}E  {r[2]:.1%} towards {r[3]:.0f}° ±{r[4]:.0f} pairs {int(r[5])}')
print('within 30° of north-south',(np.minimum(res[good,3],180-res[good,3])<30).mean().round(2),'of',good.sum())
k=k[:60000];fig,ax=plt.subplots(figsize=(5.6,7),dpi=130);ax.scatter(w['lo'][k],w['la'][k],s=.6,c='#dcdbd6',lw=0)
for r in res[good]:
    x,y=r[0]/71.5,r[1]/110.57;h=np.radians(r[3]);e=r[2]*220;ax.plot([x-e*np.sin(h)/71.5,x+e*np.sin(h)/71.5],[y-e*np.cos(h)/110.57,y+e*np.cos(h)/110.57],c='#2a78d6',lw=3,solid_capstyle='round')
for n,a,b in (('Hamburg',53.55,10),('Berlin',52.52,13.4),('Cologne',50.94,6.96),('Frankfurt',50.11,8.66),('Munich',48.14,11.56),('Leipzig',51.34,12.38)): ax.plot(b,a,'o',ms=4,c='#0b0b0b');ax.annotate(n,(b,a),(5,4),textcoords='offset points',fontsize=8,color='#0b0b0b')
ax.plot([5.9,5.9+2*.1*220/71.5],[47.35,47.35],c='#2a78d6',lw=3);ax.text(5.9,47.45,'10% quicker than across',fontsize=8,color='#52514e');ax.set_aspect(110.57/71.5);ax.axis('off');ax.set_title('Which way is quickest?\nTrips of 100 to 350 km, at the same distance',fontsize=11,loc='left',color='#0b0b0b');plt.savefig('direction/fast-direction.png',bbox_inches='tight',facecolor='#fcfcfb')
