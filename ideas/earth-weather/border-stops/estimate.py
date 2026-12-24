# estimate.py WORK : after prep.py and obs. Learns the weights, judges them on places kept back, packs them, draws border.png
import sys,warnings,zlib,numpy as np
from scipy.spatial import cKDTree
warnings.filterwarnings('ignore');S=sys.argv[1];sys.path.insert(0,S+'/season');import lib;lib.D=S+'/tick/lin/'
ll=np.load(S+'/upd/four/rep/m.npz')['ll'][:247160];nA=len(ll);g=lambda n,t:lib.get('tiles.bin',n,t);la,lo=g('latitude_e7','<i4')/1e7,g('longitude_e7','<i4')/1e7;ao=g('access_offsets','<i4');ast=g('access_stations','<i4');asc=g('access_seconds','<u2')
one=np.flatnonzero(np.diff(ao)>0)[::4000];XY=lambda a,b:np.c_[a*110.57,b*71.5];dd=np.hypot(*(XY(la[one],lo[one])-XY(ll[ast[ao[one]],0],ll[ast[ao[one]],1])).T);print('check: first station of a tile lies within km',np.quantile(dd,[.5,.99]).round(2))
org=np.fromfile('orig','<i4');n=len(org);D=np.empty((n,nA,2),'f4')
for p in range(4): D[p::4]=np.fromfile(f'ob_{p}','<f4').reshape(-1,nA,2)
T,X=D[...,0],D[...,1];reg=np.load('reg.npy');pop=np.fromfile(S+'/eof/pop.bin','<f4').astype(float)
seen=(X>0).mean(0);ob=np.flatnonzero(seen>.7);print('border stops known for 4 in 5 places',len(ob))
rng=np.random.default_rng(1);tar=np.sort(rng.choice(np.flatnonzero(np.diff(ao)>0),24000,replace=False));Y=np.empty((n,len(tar)),'f4')
for j,q in enumerate(tar):
    s=ast[ao[q]:ao[q+1]];v=T[:,s]+asc[ao[q]:ao[q+1]]/60;v[T[:,s]<0]=np.inf;Y[:,j]=v.min(1)
Y[~np.isfinite(Y)]=np.nan;treg=reg[ast[ao[tar]]];away=reg[org][:,None]!=treg[None]
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]);te=np.arange(n)%4==0;xs=XY(ll[ob,0],ll[ob,1]);xt=XY(la[tar],lo[tar]);w=pop[tar]
O=np.where(X[:,ob]>0,X[:,ob],np.nan)
# 900 places: the first 240 as before (every fourth judged), 660 more to learn from; and a Sunday
def load(f,org):
    n=len(org);T=np.empty((n,len(tar)),'f4');X=np.empty((n,len(ob)),'f4');q=[(ast[ao[i]:ao[i+1]],asc[ao[i]:ao[i+1]]/60) for i in tar]
    ds=[np.memmap(f'{f}_{p}','<f4','r').reshape(-1,nA,2) for p in range(4)]
    for k in range(n):
        d=np.array(ds[k%4][k//4]);t=np.where(d[:,0]>=0,d[:,0],np.inf);X[k]=np.where(d[ob,1]>0,d[ob,1],np.nan)
        T[k]=np.minimum.reduceat(t[AS]+AC,AO)
    T[~np.isfinite(T)]=np.nan;return T,X
ln=ao[tar+1]-ao[tar];AO=np.r_[0,np.cumsum(ln)[:-1]];ix=np.repeat(ao[tar],ln)+np.arange(ln.sum())-np.repeat(AO,ln);AS=ast[ix];AC=(asc[ix]/60).astype('f4')
org2=np.fromfile('orig2','<i4');Y2,O2=load('oc',org2);print('more places read',Y2.shape)
Y=np.r_[Y,Y2];O=np.r_[O,O2];org=np.r_[org,org2];te=np.r_[te,np.zeros(len(org2),bool)];away=reg[org][:,None]!=treg[None]
alive=np.isfinite(Y).mean(1)>.5;print('places with timetable all day',alive.sum(),'of',len(alive));te&=alive
def say(lab,P,Yt,aw):
    z=aw&~np.isnan(P)&~np.isnan(Yt);a,b=np.digitize(P,B),np.digitize(Yt,B);ok=a==b;e=np.abs(P-Yt);pl=np.array([ok[i][z[i]].mean() if z[i].sum()>500 else np.nan for i in range(len(P))])
    print(f'{lab:44} right colour {ok[z].mean():.3f} places: worst {np.nanmin(pl):.2f} one in ten {np.nanquantile(pl,.1):.2f} middle {np.nanmedian(pl):.2f} two steps off {(np.abs(a-b)[z]>1).mean():.4f} error middle {np.median(e[z]):.1f}',flush=True);return z,ok,pl
Yt,aw=Y[te],away[te]

import lzma
def model2(k,lam,step=None,far=0,A2=None,days=None):
    """as model; weights rounded to step and packed; far: no training place within so many km of the judged ones (judged in 5 groups)"""
    idx=np.flatnonzero(te);P=np.full((len(idx),len(tar)),np.nan,'f4');size=0;ho=XY(ll[org,0],ll[org,1]);groups=[np.arange(len(idx))] if not far else np.array_split(np.argsort(ho[idx,0]),10)
    for gi in groups:
        allt=np.flatnonzero(~te&alive)
        if far: allt=allt[cKDTree(ho[idx[gi]]).query(ho[allt])[0]>far]
        for r in np.unique(treg):
            t=np.flatnonzero(treg==r);c=np.flatnonzero(reg[ob]==r)
            if len(c)<4: continue
            tr=allt[reg[org[allt]]!=r];a=O[:,c];g=np.isfinite(a[tr]).mean(0)>.7;m=np.nanmean(a[tr][:,g],0)
            def full(a): a=a[:,g];w=np.nanmean(a-m,1,keepdims=True);return np.where(np.isnan(a),w+m,a)-m
            A=full(a[tr]);h=np.isfinite(A).all(1);A=A[h];y=Y[tr[h]][:,t];ym=np.nanmean(y,0);y=np.where(np.isnan(y),ym,y)-ym;U,s,V=np.linalg.svd(A,full_matrices=False);q=min(k,len(s));sc=s[:q]/np.sqrt(len(A))
            co=(sc*s[:q]/(s[:q]**2+lam*len(A)))[:,None]*(U[:,:q].T@y)
            if step:
                qB=np.round(co/step).astype('i2');co=qB*np.float32(step);ym=np.round(ym);o=np.lexsort((xt[t,1],xt[t,0]//6));size+=len(lzma.compress(np.diff(qB[:,o],axis=1,prepend=0).astype('i2').tobytes()+np.diff(ym[o],prepend=0).astype('i2').tobytes(),preset=9))+V[:q].size
            P[np.ix_(gi,t)]=full(O[idx[gi]][:,c] if A2 is None else A2[gi][:,c])@(V[:q].T/sc)@co+ym
    return P,size

j=te[:240];Yw,Ow=Y,O;Yt,aw=Y[te],away[te]
Ys,Os=load('os',org[:240]);sub=np.zeros(len(te),bool);sub[:240]=True
keep=(te,alive,Y,O)
alive=alive&sub;P,_=model2(80,100);say('weekday learnt on 180 weekday places',P,Yt,aw)
Y=np.full_like(Yw,np.nan);O=np.full_like(Ow,np.nan);Y[:240]=Ys;O[:240]=Os;P,_=model2(80,100);say('Sunday learnt on 180 Sunday places',P,Y[te],aw)
te,alive,Y,O=keep;P,z=model2(32,50,2);z0,ok,pl=say('for the picture',P,Yt,aw)
q=z0&(Yt<360);print('under 6 h: right',ok[q].mean(),'one step off or less',(np.abs(np.digitize(P,B)-np.digitize(Yt,B))[q]<=1).mean())
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt;from matplotlib.colors import ListedColormap,BoundaryNorm
near=(~aw).sum(1);cand=np.argsort(np.abs(pl-np.nanmedian(pl)))[:25];c=cand[np.argmin(np.nanmedian(Yt[cand],1))];i=np.flatnonzero(te)[c];print('picture: place',ll[org[i]],'right',pl[c],'region',reg[org[i]])
cm=ListedColormap(plt.cm.viridis_r(np.linspace(0,1,9)));no=BoundaryNorm([0,60,90,120,180,240,300,360,480,720],9);fig,ax=plt.subplots(1,3,figsize=(13,6.2),dpi=110)
first=np.where(aw[c],np.nan,Yt[c]);rough=np.where(aw[c],P[c],Yt[c])
for a,v,t in zip(ax,(first,rough,Yt[c]),('today, after the shared table:\nonly the home region','estimate from the border stops','exact, after all region files')):
    a.scatter(lo[tar],la[tar],c='#dddddd',s=2,lw=0);m=a.scatter(lo[tar],la[tar],c=v,cmap=cm,norm=no,s=5,lw=0,marker='s');a.plot(ll[org[i],1],ll[org[i],0],'r*',ms=12);a.set_title(t,fontsize=11);a.set_aspect(1.55);a.axis('off')
fig.colorbar(m,ax=ax,shrink=.6,label='minutes, average of departures from 6 to 20 h');fig.savefig('border.png',bbox_inches='tight')
