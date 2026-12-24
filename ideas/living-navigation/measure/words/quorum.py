"""Lists worked out place by place: after how many places does the picture point to the right area, and in which order of places soonest? Daytime averages Mon-Thu; reads all.npz, T.npy."""
import numpy as np
z=np.load('../laser/all.npz'); pop=z['s_population'].astype(float); n=z['s_n']; L=np.flatnonzero((pop>=20)&(n>0)); x=z['s_longitude_e7'][L]/1e7*70.05; y=z['s_latitude_e7'][L]/1e7*111.2; Ta=np.load('T.npy',mmap_mode='r'); r=np.random.default_rng(7)
sub=np.sort(r.choice(len(L),20000,replace=False)); rows=[]; idx=[]
for c in range(80):
    t=np.asarray(Ta[c])[L]; at=t.argmin(); t=t[sub].astype('f4'); ok=np.isfinite(t)&(t<2000)
    if ok.mean()>.5: rows.append(np.where(ok,t,np.nan)); idx.append((x[at],y[at]))
T=np.stack(rows); P=np.array(idx); X=np.c_[x[sub],y[sub]]; K=np.hypot(X[:,0]-P[:,None,0],X[:,1]-P[:,None,1]); print(len(P),'goals')
kn=np.array([0,5,10,20,50,100,200,400,900]); 
med=[np.nanmedian(T[(K>=a*.85)&(K<=a*1.15)]) if a else 5 for a in kn[:-1]]; med.append(med[-1]+400); print('usual minutes at km',dict(zip(kn.tolist(),np.round(med))))
F=np.interp(K,kn,med)
def orders(g,w):
    p=P[g]; m=(p*w[:,None]).sum(0)/w.sum(); d=np.hypot(*(p-m).T); first=int(d.argmin())
    now=[first]+[i for i in range(len(g)) if i!=first]
    far=[int(d.argmax())]
    while len(far)<len(g): rest=[i for i in range(len(g)) if i not in far]; far.append(max(rest,key=lambda i:min(np.hypot(*(p[i]-p[j])) for j in far)))
    sp=[first]
    while len(sp)<len(g): rest=[i for i in range(len(g)) if i not in sp]; sp.append(max(rest,key=lambda i:min(np.hypot(*(p[i]-p[j])) for j in sp)))
    hv=sorted(range(len(g)),key=lambda i:(-w[i],d[i]))
    near=sorted(range(len(g)),key=lambda i:d[i])
    bal=[]
    while len(bal)<len(g):
        rest=[i for i in range(len(g)) if i not in bal]; bal.append(min(rest,key=lambda i:np.hypot(*((p[bal+[i]]*w[bal+[i]][:,None]).sum(0)/w[bal+[i]].sum()-m))))
    # like the whole list: the finished places should lie, together, as all of them do: middle and spread
    ds=np.hypot(p[:,None,0]-p[None,:,0],p[:,None,1]-p[None,:,1]); W=w/w.sum(); like=[]
    def energy(q): v=w[q]/w[q].sum(); return 2*(v[:,None]*W[None]*ds[q]).sum()-(v[:,None]*v[None]*ds[np.ix_(q,q)]).sum()
    while len(like)<len(g): rest=[i for i in range(len(g)) if i not in like]; like.append(min(rest,key=lambda i:energy(like+[i])))
    return {'now':now,'nearest the middle next':near,'keeps the middle':bal,'like the whole list':like,'middle, then spread':sp,'far apart first':far,'heaviest first':hv}
for N,weights in ((4,0),(4,1),(8,0),(8,1),(16,0),(16,1)):
    out={}; share=[]
    for _ in range(300):
        g=r.choice(len(P),N,replace=False); w=(r.choice([1,1,1,2,5],N) if weights else np.ones(N)).astype(float)
        H=np.isfinite(T[g]).all(0); T0,F0=T,F
        if H.mean()<.3: continue
        TT=T[:,H]; FF=F[:,H]; share.append(H.mean()); full=(TT[g]*w[:,None]).sum(0)/w.sum(); best=full.min(); area=full<=np.quantile(full,.05)
        for name,o in orders(g,w).items():
            for k in range(0,N+1):
                a=[g[i] for i in o[:k]]; b=[g[i] for i in o[k:]]; wa=w[o[:k]]; wb=w[o[k:]]
                for fill in (0,1):
                    if k==0 and not fill: continue
                    v=(TT[a]*wa[:,None]).sum(0) if k else np.zeros(H.sum()); s=wa.sum()
                    if fill and len(b): v=v+(FF[b]*wb[:,None]).sum(0); s=w.sum()
                    v=v/s; top=v<=np.quantile(v,.05)
                    out.setdefault((name,fill,k),[]).append((full[v.argmin()]-best,(top&area).sum()/area.sum(),(np.floor(v/60)==np.floor(full/60)).mean()))
    print('share of tiles used',np.mean(share),len(share))
    print(f'\n== {N} places{", weights 1 to 5" if weights else ""}: after k places: minutes worse if one picks the best tile of the picture (middle/90%) | share of the best 5% found | right hour')
    for name in ('now','nearest the middle next','keeps the middle','like the whole list','heaviest first'):
        for fill in (0,):
            if name=='heaviest first' and not weights: continue
            print(f'{name:20s} {"rest by distance" if fill else "only finished   "}',' '.join(f'{k}:{np.median(q[:,0]):.0f}/{np.quantile(q[:,0],.9):.0f}|{100*q[:,1].mean():.0f}|{100*q[:,2].mean():.0f}' for k in ((0,1,2,3,4,6,8,12) if N>4 else (0,1,2,3)) if k<N and (name,fill,k) in out for q in [np.array(out[(name,fill,k)])]))
