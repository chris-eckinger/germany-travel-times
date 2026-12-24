# lists.py WORK : as table.py, the start as a mix of a few stations; lists of places; near tiles; picture
import sys,os
src=open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])),'table.py')).read();src=src[:src.index("P32,_=model2")].replace("'../border-stops/estimate.py'","'../border-stops/estimate.py'");exec(src)
from scipy.optimize import nnls
def start(i,m_,ctl,most):
    """mix of at most `most` stations (weights >= 0 in steps of 1/64, sum 1) and minutes, fitted on the stations ctl over 60 km away"""
    c=np.argsort(np.hypot(*(xg[:m_]-xo[i]).T))[:30];f=ctl[(np.hypot(*(xg[ctl]-xo[i]).T)>60)&np.isfinite(T0[i,ctl])];y=T0[i,f];s=1/np.maximum(y,60)
    for r in range(2):
        A=np.nan_to_num(M[c][:,f],nan=600).T;H=np.r_[np.c_[A*s[:,None],60*s,-60*s],np.r_[np.full(len(c),50.),0,0][None]];w,_=nnls(H,np.r_[y*s,50.]);keep=np.argsort(-w[:len(c)])[:most]
        if r==0: c=c[keep]
    q=np.round(w[:len(c)]*64)/64;q[0]+=1-q.sum();k=np.nanmedian(y-A@q);return c,q,round(float(k))
res={}
for m_ in (400,800):
    w,K,_=side(YG,xt,np.arange(m_),M,k=2);KK=np.round(K);tab=10*1.03**np.round(np.log(np.maximum(M[:m_,:m_],10)/10)/np.log(1.03))
    for most in (2,4,8):
        P=np.empty_like(Yt)
        for i in range(len(xo)): c,q,k=start(i,m_,np.arange(0,n,2),most);r=q@np.nan_to_num(tab[c],nan=600)+k;P[i]=r[w[:,0]]+KK[:,0]
        say(f'{m_} stations, start = mix of at most {most}',P,Yt,fe)
        if most==4:
            q_=fe&(Yt<360);print('   under 6 h',good(P)[q_].mean().round(3),'one shade off at most',(abs(np.digitize(P,B)-np.digitize(Yt,B))[q_]<=1).mean().round(4));say('   other regions only',P,Yt,aw);res[m_]=P
P=res[800];r=np.random.default_rng(4);ok=np.isfinite(Yt)
print('near tiles from the table instead of a search, 0-30, 30-60 km:',[good(P)[(D_(xo,xt)>=a)&(D_(xo,xt)<b)&ok].mean().round(3) for a,b in((0,30),(30,60))])
near=~fe
for m_ in (400,800):
    P=res[m_]
    for L in (1,2,3,5,10,20):
        a=[];b=[];t=[]
        for _ in range(150):
            l=r.choice(len(P),L,replace=False);z=ok[l].all(0);y=Yt[l].mean(0);p=np.where(near[l],Yt[l],P[l]).mean(0);p0=P[l].mean(0);a.append((np.digitize(p,B)==np.digitize(y,B))[z].mean());b.append((np.digitize(p0,B)==np.digitize(y,B))[z].mean());c=np.argsort(np.where(z,y,9e9))[:z.sum()//10];d=np.argsort(np.where(z,p0,9e9))[:z.sum()//10];t.append(np.isin(d,c).mean())
        print(f'{m_}: list of {L}: right with the 60 km around each place exact {np.mean(a):.3f} (worst {np.min(a):.2f}), table only {np.mean(b):.3f} (worst {np.min(b):.2f}); best tenth of tiles found {np.mean(t):.2f}')
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt;from matplotlib.colors import ListedColormap,BoundaryNorm
P=res[800];s=np.array([good(P)[i][ok[i]].mean() for i in range(len(P))]);cand=[i for i in np.argsort(abs(s-np.median(s)))[:12]];i=min(cand,key=lambda i:np.nanmedian(Yt[i]));print('picture',ll[org[te]][i],'right on all tiles',s[i].round(3))
cm=ListedColormap(plt.cm.viridis_r(np.linspace(0,1,9)));no=BoundaryNorm([0,60,90,120,180,240,300,360,480,720],9);fig,ax=plt.subplots(1,2,figsize=(9.6,6.6),dpi=130)
for a,v,t in zip(ax,(P[i],Yt[i]),('from the table, no search at all\n(0.23 MB for all of Germany)','exact')):
    a.scatter(lo[tar],la[tar],c='#dddddd',s=2,lw=0);m=a.scatter(lo[tar],la[tar],c=v,cmap=cm,norm=no,s=5,lw=0,marker='s');a.plot(ll[org[te]][i,1],ll[org[te]][i,0],'r*',ms=12);a.set_title(t,fontsize=11);a.set_aspect(1.55);a.axis('off')
fig.colorbar(m,ax=ax,shrink=.6,label='minutes, average of departures from 6 to 20 h');fig.savefig('table.png',bbox_inches='tight')
