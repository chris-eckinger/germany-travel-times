# two scenarios in one mean: same day, or only after a night
import numpy as np, json, warnings; warnings.simplefilter('ignore')
T=np.array(json.load(open('tiles.json')));P=json.load(open('hplaces.json'));N=len(T);w=T[:,2];H=np.arange(6,22)
print([p[:3] for p in P[::4]][:9])
def q(x,p,W): o=np.argsort(x);c=np.cumsum(W[o]);return [round(float(x[o][np.searchsorted(c,z*c[-1])]),2) for z in p]
acc=[]
for k in range(24):
    X=np.fromfile(f'h{4*k}.bin',np.uint16).reshape(N,16).astype(np.float32);bad=(X>=1440).any(1)
    # best cut: hours before c against hours from c on, by least squares (cut 1..15)
    c1=np.cumsum(X,1);c2=np.cumsum(X**2,1);n=np.arange(1,17);tot=c2[:,-1]-c1[:,-1]**2/16
    sse=np.stack([(c2[:,i]-c1[:,i]**2/n[i])+((c2[:,-1]-c2[:,i])-(c1[:,-1]-c1[:,i])**2/(15-i)) for i in range(15)],1);i=sse.argmin(1);r=np.arange(N)
    a=c1[r,i]/(i+1);b=(c1[:,-1]-c1[r,i])/(15-i);night=(X+H*60>=27*60)   # arrives after 3 in the morning
    d=np.where(night,np.nan,X);first=np.where(night.any(1),night.argmax(1),16)
    mono=(np.diff(night.astype(int),axis=1)>=0).all(1)
    acc.append(np.stack([X.mean(1),tot/16,sse[r,i]/16,a,b,i+7,night.sum(1),np.nanmean(d,1),np.nanpercentile(d,10,axis=1),np.nanpercentile(d,90,axis=1),first+6,mono,bad,np.percentile(X,10,axis=1),np.percentile(X,90,axis=1)]))
A=np.stack(acc);np.save('scen.npy',A);W=np.broadcast_to(w,(24,N));m=A[:,0];ok=(A[:,12]==0)&(m>30)&(W>0)
print('trip by day mean | hours of 16 that arrive after 3 am 10/50/90 | share of people with 1-15 such hours | mean of all vs mean of the day part (min) | range all | range of day part | two groups explain of the variance')
for x,y in ((30,60),(60,120),(120,240),(240,360),(360,480),(480,1000)):
    z=ok&(m>=x)&(m<y);u=z&(A[:,6]>0)&(A[:,6]<16);v=z&(A[:,6]<16)
    print(x,y,q(A[:,6][z],(.1,.5,.9),W[z]),round(float(W[u].sum()/W[z].sum()),2),q((m-A[:,7])[v],(.1,.5,.9),W[v]),q((A[:,14]-A[:,13])[z],(.5,.9),W[z]),q((A[:,9]-A[:,8])[v],(.5,.9),W[v]),round(float(np.average((1-A[:,2]/A[:,1])[u],weights=W[u])),2) if u.any() else '')
u=ok&(A[:,6]>0)&(A[:,6]<16);print('all pairs with both kinds',round(float(W[u].sum()/W[ok].sum()),3),'once late always late',round(float(np.average(A[:,11][u],weights=W[u])),3),'last hour with same-day arrival 10/50/90',[x-1 for x in q(A[:,10][u],(.1,.5,.9),W[u])])
s=q((A[:,0]-A[:,7])[u],(.1,.5,.9),W[u]);print('mean above day part, both kinds',s)
X=np.fromfile('h0.bin',np.uint16).reshape(N,16)
for n,la,lo in (('Kassel',51.318,9.49),('Berlin',52.525,13.37),('Goerlitz',51.147,14.97),('Flensburg',54.774,9.437),('Garmisch',47.491,11.097),('Muenchen',48.14,11.558),('Stralsund',54.309,13.078)):
    j=((T[:,0]-la)**2+((T[:,1]-lo)*.63)**2+(w<500)*9).argmin();print(n,int(w[j]),X[j].tolist(),'mean',X[j].mean().round())
