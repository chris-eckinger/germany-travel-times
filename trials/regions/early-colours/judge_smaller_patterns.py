"""judge3.py RUN RUN3 country [from places for a trial]: three ways to early colours far away, same places and tiles. Learnt on the 120 last places, judged on the 72 first.
scout    a rough timetable (trains, long-distance buses, own region) + extra minutes at one of 12 scout stations
minutes  exact times at ONE stop of the shared table + extra minutes, added hour by hour (astronomy)
patterns exact times at all table stops of the tile's region, 32 patterns (weather)
own region: exact for the last two. blank: left out where the learning says the colour is not sure."""
import numpy as np,sys,warnings,lzma,os
from scipy.spatial import cKDTree
warnings.simplefilter('ignore')
R,O,k=sys.argv[1]+'/',sys.argv[2]+'/',sys.argv[3]
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1439.99]);step=lambda v:np.searchsorted(B,v,'left').astype(int);fam=np.array([0,0,1,1,1,2,2,3,3,3,3,4,4,4,4,5]);H=np.r_[6:20];hw=np.where((H<10)|(H>15),.5,1/6).astype('f4');hw/=hw.sum()
z=np.load(R+k+'.npz');q=np.load(R+k+'.stops.npz');n=len(z['la']);S=len(q['la']);unit=2*(2*n*3+S*24);pl=np.fromfile(O+k+'.places','i4')[1:];part=[np.memmap(O+f'{k}.{i}','u2','r') for i in range(4)];m=min(len(p)//unit for p in part);P=4*m
V=np.empty((P,2,2,n,3),'f4');Q=np.empty((P,2,S,14),'f4')
for i,p in enumerate(part):
    x=np.asarray(p[:m*unit]).reshape(m,2,2*n*3+S*24);V[i::4]=x[:,:,:6*n].reshape(m,2,2,n,3)/10;Q[i::4]=x[:,:,6*n:].reshape(m,2,S,24)[...,H]
W=int(z['wide']);A=int(z['anchors']);J=n-A;la,ln=z['la'],z['ln'];to=np.memmap(sys.argv[4]+'/tile_accessOffsets.Uint32Array','u4','r');ts=np.memmap(sys.argv[4]+'/tile_accessStations.Int32Array','i4','r');rg=np.fromfile(sys.argv[4]+'/part_b.i4','i4');pla=np.memmap(sys.argv[4]+'/tile_latitudeE7.Int32Array','i4','r')[pl[:P]]/1e7;pln=np.memmap(sys.argv[4]+'/tile_longitudeE7.Int32Array','i4','r')[pl[:P]]/1e7
treg=np.fromfile(R+k+'.treg','i4')[:J];own=[np.unique(rg[ts[to[p]:to[p+1]]]) for p in pl[:P]];inside=np.array([np.isin(treg,o) for o in own]);sreg=rg[[ts[to[t]] for t in np.fromfile(R+k+'.stops','i4')[1:]]]
c=np.cos(np.radians(la.mean()));XY=np.c_[la*111.2,ln*111.2*c];cs=cKDTree(XY[J:]).query(XY[:J],12)[1]+J;km=np.hypot(XY[None,:J,0]-pla[:,None]*111.2,XY[None,:J,1]-pln[:,None]*111.2*c)
T=np.arange(min(72,P));L=np.arange(72,P)
if len(L)<40:L=np.arange(0,P,2);T=np.arange(1,P,2);print('NOT COMPLETE, half and half')
city=np.split(np.arange(W,J),np.cumsum(z['city'])[:-1]);wide=[np.flatnonzero((abs(ln[:W]-b)<3)&(abs(la[:W]-a)<6.1*np.cos(np.radians(a)))) for a,b in zip(pla,pln)]
def split(wr,u,far,al):
    a,b=far&al,far&~al;return ((a.sum()),(wr&a).sum(),(u&a).sum(),(wr&u&a).sum(),b.sum(),(wr&b).sum(),(u&b).sum(),(wr&u&b).sum())
def spread(res):return np.nanquantile(np.abs(res),.9,axis=0)
def scout(way):
    o,f=V[:,way,0,:,0],V[:,way,1,:J,0];e=np.empty(J,'f4');who=np.empty(J,int);s=np.empty(J,'f4');ok=~inside[L]&(f[L]<1439)&(km[L]>25)
    for a in range(0,J,4000):
        b=slice(a,min(J,a+4000));x=o[L][:,cs[b]];D=np.where(ok[:,b,None]&(x<1439),f[L][:,b,None]-x,np.nan);d=np.nanmedian(D,0);v=np.nanmean(np.abs(D-d),0);v[((~np.isnan(D)).sum(0)<8)|np.isnan(v)]=1e6;j=v.argmin(1);i=np.arange(len(j));e[b]=np.where(v[i,j]<1e6,d[i,j],1440);who[b]=cs[b][i,j]
    e=np.round(e);est=lambda t:np.where(inside[t],o[t,:J],np.minimum(o[t,:J],np.minimum(o[t][who]+e,1440)));s=spread(np.array([np.where(ok[i],est(t)-f[t],np.nan) for i,t in enumerate(L)]));return est,np.where(np.isnan(s),1440,s),(who,e)
def minutes(way):
    r,f=Q[:,way],V[:,way,1,:J,0];avg=(r@hw);good=np.flatnonzero((avg[L]<1439).mean(0)>.9);a1=avg[L][:,good];ok=~inside[L]&(f[L]<1439);w=ok.astype('f4');g=f[L]*w;N=np.maximum(w.sum(0),1);e=np.empty(J,'f4');who=np.empty(J,int);err=np.empty(J,'f4');sq=a1*a1;rl=r[L]
    for a in range(0,J,1000):
        b=slice(a,min(J,a+1000));d=(g[:,b].sum(0)[:,None]-w[:,b].T@a1)/N[b][:,None];v=((g[:,b]*f[L][:,b]).sum(0)[:,None]-2*(g[:,b].T@a1)+w[:,b].T@sq)/N[b][:,None]-d*d;K=min(12,len(good));top=np.argpartition(v,K-1,1)[:,:K];st=good[top];h=rl[:,st];x=np.take_along_axis(d,top,1);fb=np.where(ok[:,b],f[L][:,b],np.nan)[:,:,None]
        for _ in range(2):y=np.clip(h+x[None,:,:,None],0,1440)@hw;x=x+np.nan_to_num(np.nanmedian(fb-y,0))
        x=np.round(x);y=np.clip(h+x[None,:,:,None],0,1440)@hw;u=np.nanmean(np.abs(fb-y),0);u=np.where(np.isnan(u),1e6,u);j=u.argmin(1);i=np.arange(len(j));e[b]=x[i,j];who[b]=st[i,j];err[b]=u[i,j]
    est=lambda t:np.where(inside[t],f[t],np.clip(r[t][who]+e[:,None],0,1440)@hw);s=spread(np.array([np.where(ok[i],est(t)-f[t],np.nan) for i,t in enumerate(L)]));return est,np.where(np.isnan(s)|(err>=1e6),1440,s),(who,e)
def patterns(way,k_=32,lam=50,stepsize=2,by_tiles=False):
    avg=Q[:,way]@hw;f=V[:,way,1,:J,0];Pm=np.full((P,J),1440,'f4');size=0;stopsize=0;Lf=np.full((len(L),J),np.nan,'f4')
    for g_ in np.unique(treg):
        t=np.flatnonzero(treg==g_);cc=np.flatnonzero(sreg==g_)
        tr=np.array([l for l in L if g_ not in own[l]])
        if len(cc)<4 or len(tr)<20:continue
        half=np.arange(len(tr))%2
        def fit(use):
            a=avg[use][:,cc];mu=a.mean(0);Am=a-mu;y=f[use][:,t];ym=np.round(y.mean(0));U,s,Vt=np.linalg.svd(Am,full_matrices=False);u=min(k_,len(s));sc=np.maximum(s[:u],1e-3)/np.sqrt(len(use));co=(sc*s[:u]/(s[:u]**2+lam*len(use)))[:,None]*(U[:,:u].T@(y-ym));co=np.round(co/stepsize)*stepsize
            if by_tiles:                                      # patterns chosen by what explains the tiles: ridge, then the best few directions of the fit
                d=s*s+lam*len(use);C=(s/d)[:,None]*(U.T@(y-ym));X,sg,Rt=np.linalg.svd(np.sqrt(d)[:,None]*C,full_matrices=False);u=min(k_,int((sg>1e-3).sum()));Bk=Vt.T@(C@Rt[:u].T);sd=np.maximum((Am@Bk).std(0),1e-6);co=np.round(Rt[:u]*sd[:,None]/stepsize)*stepsize
                G=Bk/sd;g0=np.maximum(np.abs(G).max(0),1e-9)/127;G=np.round(G/g0);weights.append(len(lzma.compress(G.astype('i1').tobytes()))+2*len(mu));G=G*g0
                return (lambda who:np.clip((avg[who][:,cc]-mu)@G@co+ym,0,1440)),co,ym
            return (lambda who:np.clip((avg[who][:,cc]-mu)@(Vt[:u].T/sc)@co+ym,0,1440)),co,ym
        weights=[];est,co,ym=fit(tr);stopsize+=weights[0];Pm[:,t]=est(np.arange(P))
        for h in (0,1):Lf[np.searchsorted(L,tr[half==h])[:,None],t]=fit(tr[half!=h])[0](tr[half==h])-f[tr[half==h]][:,t]      # honest scatter: learnt on the other half
        tw=t[t<W]
        if len(tw):
            i=np.flatnonzero(t<W);o=i[np.lexsort((ln[t[i]],np.round(la[t[i]]*5)))];size+=len(lzma.compress(np.diff((co[:,o]/stepsize).astype('i2'),axis=1,prepend=0).astype('i2').tobytes()+np.diff(ym[o],prepend=0).astype('i2').tobytes()))
    s=spread(Lf);return (lambda t:np.where(inside[t],f[t],Pm[t])),np.where(np.isnan(s),1440,s),(size,stopsize)
def packed(who,e,s):
    """bytes per large tile: which stop (as a place in the list of those used by the tiles before), minutes, sureness in steps"""
    i=np.lexsort((ln[:W],np.round(la[:W]*5)));u,w=np.unique(who[:W],return_inverse=True);near=cKDTree(np.c_[q['la'],q['ln']*c]) if who.max()<S else None
    x=lambda v:len(lzma.compress(np.asarray(v).astype('i2').tobytes()));lv=np.digitize(s[:W],[5,10,15,20,30,45,60,90,120]);return (x(w[i])+x(np.clip(e[:W][i],-2000,2000)))/W,x(lv[i])/W
print(f'== {k}: places judged {len(T)}, learnt {len(L)}, table stops {S}, large tiles {W}')
for way in (0,1):
    f=V[:,way,1,:J,0];res={};always=(V[:,way,1,:J,1]<1439)&(V[:,way,1,:J,2]<1439)
    for name,fn in (('pattern06',lambda w:patterns(w,6,50,3,True)),('pattern10',lambda w:patterns(w,10,50,3,True)),('pattern16',lambda w:patterns(w,16,50,3,True)),('pattern32',lambda w:patterns(w,32,50,2,True))):
        est,s,info=fn(way);row={}
        if name[:7]=='pattern':sizes=f'{info[0]/W:.1f} bytes a large tile + {info[1]/S:.0f} a table stop'
        else:a,b=packed(*info,s);sizes=f'{a:.1f} + {b:.1f} bytes a large tile'
        for t in T:
            y=est(t);a,b=step(y),step(f[t]);sure=inside[t]|((step(np.maximum(y-s,0))==a)&(step(np.minimum(y+s,1440))==a))
            for view,i in (('wide',wide[t]),('city',city[t])):
                if not len(i):continue
                wr=a[i]!=b[i];two=np.abs(a[i]-b[i])>1;fa=fam[a[i]]!=fam[b[i]];u=sure[i];out=~inside[t][i]
                row.setdefault(view,[]).append((wr.mean(),two.mean(),fa.mean(),(wr&u).mean(),(two&u).mean(),(fa&u).mean(),1-u.mean(),wr[out].mean() if out.any() else np.nan,(u&out).sum()/max(1,out.sum()),(wr&u)[out].sum()/max(1,(u&out).sum()),wr[km[t][i]>60].mean() if (km[t][i]>60).sum()>50 else np.nan)+split(wr,u,(km[t][i]>60)&out,always[t][i]))
        for view,x in row.items():
            x=np.array(x);j=np.nanargmax(x[:,0]);jj=x[:,3].argmax();print(f"{('to','from')[way]:5}{view:5}{name:9} ALL SHOWN wrong {x[:,0].mean():5.1%} (1 in 10 above {np.quantile(x[:,0],.9):4.0%}, worst {x[j,0]:4.0%} at {pla[T[j]]:.2f},{pln[T[j]]:.2f}), two steps {x[:,1].mean():5.2%}, family {x[:,2].mean():5.1%} | ONLY SURE ONES wrong {x[:,3].mean():5.2%} (worst {x[jj,3]:4.1%} at {pla[T[jj]]:.2f},{pln[T[jj]]:.2f}), two steps {x[:,4].mean():5.2%}, family {x[:,5].mean():5.2%}, blank {x[:,6].mean():4.0%} (most {x[:,6].max():4.0%}) | outside own region wrong {np.nanmean(x[:,7]):4.0%}, sure {x[:,8].mean():4.0%} | over 60 km away right {1-np.nanmean(x[:,10]):.1%}, worst place {1-np.nanmax(x[:,10]):.0%} | OVER 60 KM AND OUTSIDE OWN REGION, REACHED at 8 and 21: {x[:,11].sum()/max(1,(x[:,11]+x[:,15]).sum()):.0%} of these, right {1-x[:,12].sum()/max(1,x[:,11].sum()):.1%}, sure {x[:,13].sum()/max(1,x[:,11].sum()):.0%} of which right {1-x[:,14].sum()/max(1,x[:,13].sum()):.1%} | NOT ALWAYS: right {1-x[:,16].sum()/max(1,x[:,15].sum()):.1%}, sure {x[:,17].sum()/max(1,x[:,15].sum()):.0%} of which right {1-x[:,18].sum()/max(1,x[:,17].sum()):.1%}"+(f' | {sizes}' if view=='wide' else ''),flush=True)
