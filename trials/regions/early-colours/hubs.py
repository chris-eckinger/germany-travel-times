"""hubs.py RUN RUN3 country DATA: chooses stations through which the large tiles 'drain' (one after the other, by how much they help, learnt on the 120 last places),
and judges on the 72 first ones what tile = EXACT time to its station + fixed minutes reaches: the best a table between these stations could do."""
import numpy as np,sys,warnings
from scipy.spatial import cKDTree
warnings.simplefilter('ignore')
R,O,k,DA=sys.argv[1]+'/',sys.argv[2]+'/',sys.argv[3],sys.argv[4]
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1439.99]);step=lambda v:np.searchsorted(B,v,'left').astype(int)
z=np.load(R+k+'.npz');q=np.load(R+k+'.stops.npz');n=len(z['la']);S=len(q['la']);unit=2*(2*n*3+S*24);pl=np.fromfile(O+k+'.places','i4')[1:];part=[np.memmap(O+f'{k}.{i}','u2','r') for i in range(4)];m=min(len(p)//unit for p in part);P=4*m;W=int(z['wide']);J=n-int(z['anchors'])
F=np.empty((P,2,n),'f4')
for i,p in enumerate(part):F[i::4]=p[:m*unit].reshape(m,2,2*n*3+S*24)[:,:,:6*n].reshape(m,2,2,n,3)[:,:,1,:,0]/10
la,ln=z['la'],z['ln'];rd=lambda f,t:np.memmap(DA+'/'+f,t,'r');pla,pln=rd('tile_latitudeE7.Int32Array','i4')[pl[:P]]/1e7,rd('tile_longitudeE7.Int32Array','i4')[pl[:P]]/1e7
c=np.cos(np.radians(la.mean()));km=np.hypot((la[None,:W]-pla[:,None])*111.2,(ln[None,:W]-pln[:,None])*111.2*c);to=rd('tile_accessOffsets.Uint32Array','u4');ts=rd('tile_accessStations.Int32Array','i4');rg=np.fromfile(DA+'/part_b.i4','i4');treg=np.fromfile(R+k+'.treg','i4')[:W];inside=np.array([np.isin(treg,np.unique(rg[ts[to[p]:to[p+1]]])) for p in pl[:P]]);always=((np.concatenate([p[:m*unit].reshape(m,2,2*n*3+S*24)[:,:,:6*n].reshape(m,2,2,n,3)[:,:,1,:W,1:] for p in part])[np.argsort(np.concatenate([np.arange(i,P,4) for i in range(4)]))])<14390).all(-1);T,L=np.arange(72),np.arange(72,P)
tiles=np.fromfile(R+k+'.tiles','i4')[1:];_,u=np.unique(tiles[J:n],return_index=True);cand=J+u;ok=(F[L][:,:,cand]<1439).mean((0,1))>.8;cand=cand[ok];r=np.random.default_rng(5);cand=np.sort(r.choice(cand,min(4000,len(cand)),replace=False))
sample=np.sort(r.choice(W,min(4000,W),replace=False));C=np.zeros((len(sample),len(cand)),'f4')
def mean_sd(f,w,x):N=np.maximum(w.sum(0),1)[:,None];d=((f*w).sum(0)[:,None]-w.T@x)/N;return d,np.sqrt(np.maximum(((f*f*w).sum(0)[:,None]-2*(f*w).T@x+w.T@(x*x))/N-d*d,0))
for way in (0,1):f=F[L,way][:,sample];w=((f<1439)&(km[L][:,sample]>60)).astype('f4');C+=np.minimum(mean_sd(f,w,F[L,way][:,cand])[1],60)
cur=np.full(len(sample),120.,'f4');picked=[]
for _ in range(min(800,len(cand))):h=np.minimum(cur[:,None],C).sum(0).argmin();picked.append(h);cur=np.minimum(cur,C[:,h])
hubs=cand[picked];print(f'{k}: places {P}, candidates {len(cand)}, large tiles {W}',flush=True)
for K in (400,800):
    if K>len(hubs):break
    for way in (0,1):
        x=F[:,way][:,hubs[:K]];e=np.empty(W);who=np.empty(W,int)
        for a in range(0,W,4000):
            b=slice(a,min(W,a+4000));f=F[L,way][:,b];w=((f<1439)&(km[L][:,b]>60)).astype('f4');d,s=mean_sd(f,w,x[L]);j=s.argmin(1);who[b]=j;e[b]=np.round(np.nan_to_num(np.nanmedian(np.where(w>0,f-x[L][:,j],np.nan),0),nan=1440))
        y=np.clip(x[T][:,who]+e,0,1440);f=F[T,way][:,:W];see=(abs(ln[None,:W]-pln[T,None])<3)&(abs(la[None,:W]-pla[T,None])<6.1*np.cos(np.radians(pla[T,None])))&(km[T]>60);bad=(step(y)!=step(f))&~inside[T];al=always[T,way];out=see&~inside[T];g=np.array([bad[i][see[i]].mean() if see[i].sum()>50 else np.nan for i in range(len(T))]);print(f"  {K:4} stations {('to','from')[way]:4} tiles over 60 km away: right {1-np.nanmean(g):.1%}, worst place {1-np.nanmax(g):.0%} (own region exact) | outside own region right {1-(bad&out).sum()/out.sum():.1%}, reached at 8 and 21 {1-(bad&out&al).sum()/(out&al).sum():.1%}, not always {1-(bad&out&~al).sum()/max(1,(out&~al).sum()):.1%}",flush=True)
np.save(O+k+'.hubs.npy',hubs)
