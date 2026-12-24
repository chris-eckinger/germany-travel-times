# dry.py WORK : do the catchments hold on Sundays, when the small lines dry up? 800 stations (after basins.py, table.py), 59 judged places, searches for Monday-Thursday (hw) and for Sunday with Monday behind it (hs)
import sys,warnings,numpy as np
from scipy.optimize import nnls
warnings.filterwarnings('ignore');S=sys.argv[1];sys.path[:0]=[S+'/season'];import lib;lib.D=S+'/tick/lin/';g=lambda n,t:lib.get('tiles.bin',n,t);ao=g('access_offsets','<i4').astype('i8');ast=g('access_stations','<i4');asc=g('access_seconds','<u2');la,lo=g('latitude_e7','<i4')/1e7,g('longitude_e7','<i4')/1e7;pop=np.fromfile(S+'/eof/pop.bin','<f4').astype(float)
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]);nA=247160;z=np.load('P.npz');tar=z['tar'];o=np.fromfile('orig_h','<i4');n0=len(z['org']);G=o[n0:];n=len(G)
m=np.load(S+'/upd/four/rep/m.npz',allow_pickle=True);ll=m['ll'][:nA];nm=m['names'][:nA].astype(str);XY=lambda a,b:np.c_[a*110.57,b*71.5];xy=XY(ll[:,0],ll[:,1]);xt=XY(la[tar],lo[tar]);xg=xy[G];xo=xy[o[:n0]];D=lambda a,b:np.hypot(a[:,0][:,None]-b[:,0],a[:,1][:,None]-b[:,1]);w_=pop[tar]
ln=ao[tar+1]-ao[tar];AO=np.r_[0,np.cumsum(ln)[:-1]];ix=np.repeat(ao[tar],ln)+np.arange(ln.sum())-np.repeat(AO,ln);AS=ast[ix];AC=(asc[ix]/60).astype('f4')
def load(f):
    ds=[np.memmap(f'{f}_{p}','<f4','r').reshape(-1,nA,2) for p in range(4)];T=np.empty((len(o),n),'f4');Y=np.empty((len(o),len(tar)),'f4')
    for k in range(len(o)): v=np.array(ds[k%4][k//4][:,0]);v=np.where(v>=0,v,np.inf);v[o[k]]=0;T[k]=v[G];Y[k]=np.minimum.reduceat(v[AS]+AC,AO)
    T[~np.isfinite(T)]=np.nan;Y[~np.isfinite(Y)]=np.nan;return T[:n0],Y[:n0],T[n0:],Y[n0:]
W,Q=load('hw'),load('hs')
def tiles(M,Yg):
    V=np.where(D(xg,xt)>60,Yg,np.nan);C_=np.full((len(tar),n),99.,'f4');K=np.full_like(C_,np.nan)
    for a in range(n):
        z=np.flatnonzero(np.hypot(*(xt-xg[a]).T)<120);d=V[:,z]-M[:,a][:,None];k=np.nanmedian(d,0);ok=np.isfinite(d).sum(0)>.6*np.isfinite(V[:,z]).sum(0);C_[z,a]=np.where(ok,np.nan_to_num(np.nanmean(np.minimum(abs(d-k),60),0),nan=99),99);K[z,a]=k
    return C_,K
Cw,Kw=tiles(W[2],W[3]);Cs,Ks=tiles(Q[2],Q[3]);a=np.arange(len(tar));w,s=Cw.argmin(1),Cs.argmin(1);fe=D(xo,xt)>60
def start(T,M):
    P=np.empty((n0,n),'f4')
    for i in range(n0):
        c=np.argsort(np.hypot(*(xg-xo[i]).T))[:30];c=c[np.isfinite(M[c]).mean(1)>.2];f=np.arange(0,n,2);f=f[(np.hypot(*(xg[f]-xo[i]).T)>60)&np.isfinite(T[i,f])];f=f[np.isfinite(M[c][:,f]).mean(0)>.6]
        if len(f)<20: P[i]=np.nan;continue
        y=T[i,f];sc=1/np.maximum(y,60)
        for r in(0,1): A=np.nan_to_num(M[c][:,f],nan=1440).T;q=nnls(np.r_[np.c_[A*sc[:,None],60*sc,-60*sc],np.r_[np.full(len(c),50.),0,0][None]],np.r_[y*sc,50.])[0];c=c[np.argsort(-q[:len(c)])[:4]] if r==0 else c
        q=np.round(q[:len(c)]*64)/64;q[0]+=1-q.sum();A=M[c];mi=np.isnan(A);r=np.nansum(A*q[:,None],0)/np.maximum((~mi*q[:,None]).sum(0),1e-9);r[(mi*q[:,None]).sum(0)>.5]=np.nan;P[i]=r+round(float(np.median(y-np.nan_to_num(M[c][:,f],nan=1440).T@q)))
    return P
Sw,Ss=start(W[0],W[2]),start(Q[0],Q[2])
def say(lab,P,Y):
    z=fe&np.isfinite(Y);gd=np.digitize(np.nan_to_num(P,nan=9999),B)==np.digitize(np.nan_to_num(Y,nan=-1),B);pl=np.array([gd[i][z[i]].mean() for i in range(n0) if z[i].sum()>2000]);q=z&(Y<360);print(f'{lab:66} right {gd[z].mean():.3f} worst place {pl.min():.2f} | under 6 h {gd[q].mean():.2f} | middle error {np.nanmedian(abs(P-Y)[z]):.0f}')
r=np.round;print('pairs with a trip at every hour: weekday',np.isfinite(W[1]).mean().round(3),'Sunday',np.isfinite(Q[1]).mean().round(3),'| table',np.isfinite(W[2]).mean().round(3),np.isfinite(Q[2]).mean().round(3))
say('weekday, table only',Sw[:,w]+r(Kw[a,w]),W[1]);say('SUNDAY: weekday times taken as they are',W[1],Q[1])
say('Sunday: only the table from Sunday, stations and minutes of the week',Ss[:,w]+r(Kw[a,w]),Q[1]);say('Sunday: stations of the week, minutes and table of Sunday',Ss[:,w]+r(Ks[a,w]),Q[1]);say('Sunday: everything learnt anew',Ss[:,s]+r(Ks[a,s]),Q[1])
kd=(Ks-Kw)[a,w];ok=np.isfinite(kd);kf=np.nan_to_num(np.nanmedian(kd));say(f'Sunday: stations of the week, minutes of the week + {kf:.0f} for all',Ss[:,w]+r(Kw[a,w])+kf,Q[1])
def wq(x,q,p): i=np.argsort(x);c=np.cumsum(q[i]);return x[i][np.searchsorted(c,p*c[-1])]
print('same station on both days: tiles',(w==s).mean().round(3),'residents',np.average(w==s,weights=w_).round(3),'| the station of the week is as good within 1 minute on Sunday: tiles',(Cs[a,w]-Cs[a,s]<1).mean().round(3))
# where does the Sunday loss arise: between the stations or between tile and station?
z=fe&np.isfinite(Q[1])&np.isfinite(W[1]);tot=(Q[1]-W[1]);i,j=np.where(z&np.isfinite(kd)[None]&np.isfinite(Q[0][:,w])&np.isfinite(W[0][:,w]));t=tot[i,j];b=(Q[0][:,w]-W[0][:,w])[i,j];k=t-b;q=w_[j]
print('Sunday against weekday, minutes more, tiles: all the way mean',t.mean().round(1),'between the stations',b.mean().round(1),'tile to its station',k.mean().round(1),'| residents',np.average(t,weights=q).round(1),np.average(b,weights=q).round(1),np.average(k,weights=q).round(1))
d=np.hypot(*(xt-xg[w]).T);kk=np.where(ok,kd,np.nan)
for A,E in ((0,3),(3,8),(8,15),(15,30),(30,60)): x=(d>=A)&(d<E)&ok;print(f'  tiles {A}-{E} km from their station: share {x.mean():.2f}, Sunday minutes more to the station: middle {np.median(kd[x]):.0f}, one in four over {np.quantile(kd[x],.75):.0f}, one in ten over {np.quantile(kd[x],.9):.0f}')
print('minutes more to the station, residents: middle',wq(kd[ok],w_[ok],.5).round(0),'one in ten over',wq(kd[ok],w_[ok],.9).round(0),'| no estimate on Sunday (hardly reachable): tiles',(~ok).mean().round(3),'residents',np.average(~ok,weights=w_).round(3))
np.savez('dry.npz',kd=kd,w=w,s=s,tar=tar,G=G)
# who is left out, and how much of the loss belongs to the starting place itself
f=np.isfinite(Q[1]);print('pairs without a trip at every hour on Sunday: places with none at all',(f.mean(1)<.01).sum(),'of',n0,'| the other places: pairs left out',(~f[f.mean(1)>.01]).mean().round(3),'| tiles left out from over half of these places',((~f[f.mean(1)>.01]).mean(0)>.5).mean().round(3),'residents',np.average((~f[f.mean(1)>.01]).mean(0)>.5,weights=w_).round(3))
far=D(xg,xg)>60;dM=np.where(far,Q[2]-W[2],np.nan);rank=np.argsort(-m['cnt'][:,:nA].sum(0)[G]);big=rank[:60]
print('station to station, Sunday minutes more: all 800 mean',np.nanmean(dM).round(1),'| 60 busiest to 60 busiest',np.nanmean(dM[np.ix_(big,big)]).round(1),'| from the 60 busiest to all',np.nanmean(dM[big]).round(1),'| from all to the 60 busiest',np.nanmean(dM[:,big]).round(1))
v=np.nanmean(np.where(D(xo,xg[big])>60,(Q[0]-W[0])[:,big],np.nan),1);print('from the judged places to the 60 busiest: quarter, middle, three quarters, most',np.nanquantile(v,[.25,.5,.75,1]).round(0))
u=np.where(D(xg[big],xt)>60,(Q[3]-W[3])[big],np.nan);U=np.nanmean(u,0);x=np.isfinite(U);print('from the 60 busiest to the tiles: mean',U[x].mean().round(1),'residents',np.average(U[x],weights=w_[x]).round(1),'middle',np.median(U[x]).round(0),'one in ten over',np.quantile(U[x],.9).round(0),'| tiles that cannot be reached at every hour',(np.isfinite(u).mean(0)[np.isfinite(W[3][big]).any(0)]<.5).mean().round(3))
