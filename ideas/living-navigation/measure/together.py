# a day together: all leave home from 8 am, all are home by 10 pm. How long are they together, and where is it longest?
#   D = folder of matrix.c with direction 1 (from the homes), B = the same homes with direction 0 (to the homes)
import sys; from lib import *
B_=os.environ['B']; first=NA+NT; R,_=rows(); go=np.asarray(R)[:NT,first:].astype(float)/10
back=np.zeros((NT,C,4)); 
for p in range(4):
    a=np.fromfile(f'{B_}/m0_{p}.u16',np.uint16).reshape(-1,C,4); back[np.arange(p,NT,4)]=a/10
back=back[:,first:]; rng=np.random.default_rng(7); q=np.sort(rng.choice(go.shape[1],12000,False))
there=go[:,q,0]; home=back[:,q,2]; day=go[:,q,:]; avg=(2*day[...,0]+day[...,1]+2*day[...,2])/5
LA,LO=la[first:][q],lo[first:][q]; DAY=14*60
def group(n,near):
    if not near: return rng.choice(NT,n,False)
    while True:
        c=rng.integers(NT); d=np.where(km(sla[c],slo[c],sla[:NT],slo[:NT])<near)[0]
        if len(d)>=n: return rng.choice(d,n,False)
def fair(x):
    s=np.sort(x,0); n=len(x); return ((2*np.arange(1,n+1)-1)[:,None]*s).sum(0)/n**2
print('hours together at the best place of each rule; how often none of the places gives 4 hours')
for n in (2,3,5):
    for near in (None,200,100):
        out=[];no=0;area=[];dist=[]
        for _ in range(300):
            g=group(n,near); t=np.maximum(DAY-there[g].max(0)-home[g].max(0),0)/60; a=avg[g]; m=a.mean(0); f=fair(a); l=a.max(0); k=np.argmax(t); no+=t[k]<4
            i=[k,np.argmin(m),np.argmin(f),np.argmin(l)]; out.append([t[j] for j in i]); area.append((t>=4).mean()*100); dist.append(m[k]-m.min())
        o=np.array(out); print(f'{n} people, within {near} km: median hours together '+', '.join(f'{w} {v:.1f}' for w,v in zip(('longest-together','average','short and fair','longest trip'),np.median(o,0)))+f' | none with 4 h: {no/3:.0f}% | average place loses over 1 h: {100*np.mean(o[:,0]-o[:,1]>1):.0f}%, fair {100*np.mean(o[:,0]-o[:,2]>1):.0f}% | extra average trip at the longest-together place {np.mean(dist):.0f} min | share of cells with 4 h {np.median(area):.0f}%')
