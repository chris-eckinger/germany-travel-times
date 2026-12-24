# table.py WORK : no search at all. start -> its station -> table station x station -> station of the tile -> tile. Everything learnt from 800 searches (og), judged on 59 places never used
import sys,os,time
src=open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])),'../border-stops/estimate.py')).read();src=src[:src.index("j=te[:240];Yw,Ow=Y,O")];exec(src)
xy=XY(ll[:,0],ll[:,1]);G=np.fromfile('orig_g','<i4');n=len(G);M=np.full((n,n),np.nan,'f4');YG=np.full((n,len(tar)),np.nan,'f4');blk=np.flatnonzero((np.diff(ao)>0)&(la>50.5)&(la<51.1)&(lo>9)&(lo<9.9))   # a piece in full detail
lnb=ao[blk+1]-ao[blk];AOb=np.r_[0,np.cumsum(lnb)[:-1]];ib=np.repeat(ao[blk],lnb)+np.arange(lnb.sum())-np.repeat(AOb,lnb);ASb=ast[ib];ACb=(asc[ib]/60).astype('f4');YB=np.full((n,len(blk)),np.nan,'f4')
ds=[np.memmap(f'og_{p}','<f4','r').reshape(-1,nA,2) for p in range(4)]
for k in range(n):
    v=np.array(ds[k%4][k//4][:,0]);v=np.where(v>=0,v,np.inf);M[k]=v[G];YG[k]=np.minimum.reduceat(v[AS]+AC,AO);YB[k]=np.minimum.reduceat(v[ASb]+ACb,AOb)
for a in (M,YG,YB): a[~np.isfinite(a)]=np.nan
np.fill_diagonal(M,0);T0=np.full((te.sum(),n),np.nan,'f4');idx=np.flatnonzero(te);dob=[np.memmap(f'ob_{p}','<f4','r').reshape(-1,nA,2) for p in range(4)]
for j,k in enumerate(idx): v=np.array(dob[k%4][k//4][:,0])[G];T0[j]=np.where(v>=0,v,np.nan)
print('stations',n,'table known',np.isfinite(M).mean().round(3),'tiles in the full piece',len(blk));xg=xy[G];xo=xy[org[te]];D_=lambda a,b:np.hypot(a[:,0][:,None]-b[:,0],a[:,1][:,None]-b[:,1])
def side(V,X,use,T,k=3,rad=90):
    """V[row,col]: true times row station -> col thing; T[row,use]: table; per col the k best stations and their minutes, learnt from rows over 60 km away"""
    far=D_(xg,X)>60;V=np.where(far,V,np.nan);C=np.full((X.shape[0],len(use)),99.,'f4');K=np.zeros_like(C)
    for j,u in enumerate(use):
        z=np.flatnonzero(np.hypot(*(X-xg[u]).T)<rad)
        if len(z): d=V[:,z]-T[:,u][:,None];c=np.nanmedian(d,0);K[z,j]=np.nan_to_num(c);C[z,j]=np.nan_to_num(np.nanmean(np.minimum(abs(d-c),60),0),nan=99)
    w=np.argsort(C,1)[:,:k];return w,np.take_along_axis(K,w,1),np.take_along_axis(C,w,1)
fe=D_(xo,xt)>60;good=lambda P:np.digitize(P,B)==np.digitize(Yt,B)
P32,_=model2(32,50,2)
import pickle
for m_ in (100,200,400,800):
    use=np.arange(m_);w,K,_=side(YG,xt,use,M)
    # the start: also a station and minutes, fitted on every second station of the table (stored beforehand), wants a time to each of them
    ctl=np.arange(0,n,2);near=D_(xo,xg[use]);wa=np.zeros((len(xo),3),int);Ka=np.zeros((len(xo),3),'f4')
    for i in range(len(xo)):
        c=np.argsort(near[i])[:25];f=ctl[np.hypot(*(xg[ctl]-xo[i]).T)>60];d=T0[i,f]-M[c][:,f];k=np.nanmedian(d,1);e=np.nanmean(np.minimum(abs(d-k[:,None]),60),1);o=np.argsort(e)[:3];wa[i]=c[o];Ka[i]=np.round(k[o])
    KK=np.round(K);M2=np.round(M);say(f'{m_}: search known at the start, 1 station per tile',T0[:,w[:,0]]+KK[:,0],Yt,fe)
    P1=M2[wa[:,0]][:,w[:,0]]+KK[:,0]+Ka[:,:1];say(f'{m_}: TABLE ONLY, 1 and 1',P1,Yt,fe)
    P3=np.nanmean([M2[wa[:,a]][:,w[:,b]]+KK[:,b]+Ka[:,a][:,None] for a in range(3) for b in range(3)],0);say(f'{m_}: TABLE ONLY, 3 and 3, mean',P3,Yt,fe);say('   the same, other regions only',P3,Yt,aw)
    q=fe&(Yt<360)&np.isfinite(P3);print('   under 6 h',good(P3)[q].mean().round(3))
    V=M2[:m_,:m_];st=np.where(np.isfinite(V),np.round(np.log(np.maximum(V,10)/10)/np.log(1.03)),0).astype('u1');o=np.lexsort((xg[:m_,1],xg[:m_,0]//60));st=st[o][:,o];z1=len(lzma.compress(np.diff(st.astype('i2'),axis=1,prepend=0).astype('i1').tobytes(),preset=9));z2=len(lzma.compress(st.tobytes(),preset=9))
    wb,Kb,_=side(YB,XY(la[blk],lo[blk]),use,M);s1=len(lzma.compress(np.r_[wb[:,0]].astype('<i2').tobytes(),preset=9));s2=len(lzma.compress(np.round(Kb[:,0]).astype('i2').tobytes(),preset=9));print(f'   table in steps of 3%: {min(z1,z2)/1e3:.0f} KB; per tile in full detail: station {s1/len(blk):.2f} + minutes {s2/len(blk):.2f} bytes -> Germany {(s1+s2)/len(blk)*np.sum(np.diff(ao)>0)/1e6:.2f} MB for 1 station')
    if m_==800:
        Mq=10*1.03**np.round(np.log(np.maximum(M,10)/10)/np.log(1.03));say('   table rounded to 3%',np.nanmean([Mq[wa[:,a]][:,w[:,b]]+KK[:,b]+Ka[:,a][:,None] for a in range(3) for b in range(3)],0),Yt,fe)
        t=time.time();
        for _ in range(20): _x=M2[wa[0,0]][w[:,0]]+KK[:,0]
        print('   ms for 24,000 tiles',(time.time()-t)*50);say('32 patterns of the border stops, same tiles',P32,Yt,fe&aw);say('800, same tiles',P3,Yt,fe&aw)
        i=np.argsort(np.array([good(P3)[i][fe[i]].mean() for i in range(len(P3))]))[len(P3)//2];pickle.dump((i,P3[i],Yt[i],fe[i],xt,xo[i],w,KK),open('table.pkl','wb'))
