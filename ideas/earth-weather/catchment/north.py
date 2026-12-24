# north.py WORK : the table without a search, in Sweden and Norway and across their border (after join.py, pick.py, obs)
import sys,warnings,lzma,numpy as np
from scipy.optimize import nnls
warnings.filterwarnings('ignore');W=sys.argv[1];m=np.load(W+'/net.npz');cnt,xyz,land=m['cnt'],m['xyz'],m['land'];N=len(cnt);exec(open(sys.argv[0].replace('north.py','tiles.py')).read())
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]);G=np.fromfile(W+'/orig_g','<i4');org=np.fromfile(W+'/orig','<i4');T,Y=read('ob',org,G);M,YG=read('og',G,G);j=np.flatnonzero((np.arange(len(org))%5==0)&(np.isfinite(Y).mean(1)>.1));print('judged places',len(j),'left out, hardly anything reached all day',(np.arange(len(org))%5==0).sum()-len(j));T,Y,org=T[j],Y[j],org[j];xg,xo=xyz[G],xyz[org];D=lambda a,b:np.linalg.norm(a[:,None]-b[None],axis=2)
fe=D(xo,xt)>60;lo_,lt,lg=land[org],co,land[G];ok=np.isfinite(Y)
print('pairs with a trip at every hour (within 24 h): Sweden inside',ok[lo_==0][:,lt==0].mean().round(2),'Norway inside',ok[lo_==1][:,lt==1].mean().round(2),'across',ok[lo_==0][:,lt==1].mean().round(2),ok[lo_==1][:,lt==0].mean().round(2))
kinds=[('inside Sweden',(lo_[:,None]==0)&(lt[None]==0)),('inside Norway',(lo_[:,None]==1)&(lt[None]==1)),('across the border',lo_[:,None]!=lt[None])]
def say(lab,P):
    g=(np.digitize(np.nan_to_num(P,nan=9999),B)==np.digitize(np.nan_to_num(Y,nan=-1),B))
    for k,z in kinds:
        z=z&fe&ok;pl=np.array([g[i][z[i]].mean() for i in range(len(g)) if z[i].sum()>200]);q=z&(Y<360);one=np.abs(np.digitize(np.nan_to_num(P,nan=9999),B)-np.digitize(np.nan_to_num(Y,nan=1),B))<=1
        cm=np.bincount(np.digitize(Y[z],B)).max()/z.sum();print(f'  {lab:34} {k:18} right {g[z].mean():.3f} places: worst {pl.min():.2f} one in ten {np.quantile(pl,.1):.2f} | at most one shade off {one[z].mean():.3f} | error middle {np.nanmedian(abs(P-Y)[z]):.0f} min | under 6 h {g[q].mean():.2f} ({q.sum()/z.sum():.0%}) | one colour for all {cm:.2f} | no estimate {np.isnan(P)[z].mean():.3f}')
def tiles(use,rad=150):
    V=np.where(D(xg,xt)>60,YG,np.nan);C=np.full((len(xt),len(use)),99.,'f4');K=np.zeros_like(C)
    for a,u in enumerate(use):
        z=np.flatnonzero(np.linalg.norm(xt-xg[u],axis=1)<rad)
        if len(z): d=V[:,z]-M[:,u][:,None];k=np.nanmedian(d,0);n_=np.isfinite(V[:,z]).sum(0);C[z,a]=np.where(np.isfinite(d).sum(0)>.6*n_,np.nan_to_num(np.nanmean(np.minimum(abs(d-k),60),0),nan=99),99);K[z,a]=np.nan_to_num(k)
    w=C.argmin(1);global none;none=C.min(1)>98;return np.array(use)[w],np.round(K[np.arange(len(w)),w])
def start(i,use,most=4):
    use=np.array(use);use=use[np.isfinite(M[use]).mean(1)>.2];c=use[np.argsort(np.linalg.norm(xg[use]-xo[i],axis=1))[:30]];f=np.arange(0,len(G),2);f=f[(np.linalg.norm(xg[f]-xo[i],axis=1)>60)&np.isfinite(T[i,f])];f=f[np.isfinite(M[c][:,f]).mean(0)>.6];y=T[i,f];s=1/np.maximum(y,60)
    for r in(0,1):
        A=np.nan_to_num(M[c][:,f],nan=1440).T;w,_=nnls(np.r_[np.c_[A*s[:,None],60*s,-60*s],np.r_[np.full(len(c),50.),0,0][None]],np.r_[y*s,50.]);keep=np.argsort(-w[:len(c)])[:most];c=c[keep] if r==0 else c
    q=np.round(w[:len(c)]*64)/64;q[0]+=1-q.sum();return c,q,round(float(np.median(y-A@q)))
for n in(200,400,800):
    use=np.arange(n);w,K=tiles(use);print(n,'stations for both countries together,',(lg[:n]==0).sum(),'in Sweden');say('search known at the start',T[:,w]+K)
    P=np.empty_like(Y)
    for i in range(len(xo)): c,q,k=start(i,use);A=M[c];mis=np.isnan(A);r=np.nansum(A*q[:,None],0)/np.maximum((~mis*q[:,None]).sum(0),1e-9);r[(mis*q[:,None]).sum(0)>.5]=np.nan;P[i]=(r+k)[w]+K
    say('TABLE ONLY',P)
    V=M[:n,:n];s=np.where(np.isfinite(V),np.round(np.log(np.maximum(V,10)/10)/np.log(1.03)),255).astype('u1');o=np.lexsort((xg[:n,1],xg[:n,0]//60));s=s[o][:,o];print('   table',min(len(lzma.compress(a.tobytes(),preset=9)) for a in(s,np.diff(s.astype('i2'),axis=1,prepend=0).astype('i1')))//1000,'KB')
# two tables made apart, one per country, and only the times between them learnt together: do tiles near the border hang on a station abroad?
none0=none.copy();near=(co!=lg[w])&~none0;print('tiles without any station (hardly ever reached)',none0.mean().round(3),'share of the judged pairs on them',(fe&ok)[:,none0].sum()/(fe&ok).sum());Pj=P.copy();border=np.array([np.linalg.norm(xt[co!=co[i]][::3]-xt[i],axis=1).min() for i in range(len(xt))])<50;print('tiles that drain through a station in the other country',near.mean().round(3),'of those within 50 km of the other side',near[border].mean().round(3),border.mean().round(3))
wh=[tiles(np.flatnonzero(lg==a)) for a in(0,1)];w2=np.where(co==0,wh[0][0],wh[1][0]);K2=np.where(co==0,wh[0][1],wh[1][1]);P=np.empty_like(Y)
for i in range(len(xo)): c,q,k=start(i,np.flatnonzero(lg==lo_[i]));A=M[c];mis=np.isnan(A);r=np.nansum(A*q[:,None],0)/np.maximum((~mis*q[:,None]).sum(0),1e-9);r[(mis*q[:,None]).sum(0)>.5]=np.nan;P[i]=(r+k)[w2]+K2
e=np.abs(P-Pj);g=lambda P:(np.digitize(np.nan_to_num(P,nan=9999),B)==np.digitize(np.nan_to_num(Y,nan=-1),B));z=fe&ok;print('each side only through stations of its own country: tiles with another station',(w2!=w).mean().round(3),'estimates that differ',(e[z]>.5).mean().round(4),'places with another start',sum(np.nanmax(np.where(z[i]&(w2==w)&(K2==K),e[i],0))>.5 for i in range(len(xo))));say('TABLE ONLY',P)
q=z&(w2!=w)&~none0;print('  all pairs, together and apart',g(Pj)[z].mean().round(5),g(P)[z].mean().round(5),'pairs on changed tiles',(q.sum()/z.sum()).round(4));print('  only on the tiles that change: together',g(Pj)[q].mean().round(3),'apart',g(P)[q].mean().round(3));q=z&border;print('  tiles near the border: together',g(Pj)[q].mean().round(3),'apart',g(P)[q].mean().round(3))
# what a table per country cannot give: across the border by adding inside times over the best shared station
np.savez(W+'/res.npz',P=Pj,Y=Y,co=co,org=org)

