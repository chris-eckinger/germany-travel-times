# gate.py WORK : one gate per tile, gates only among the border stops the page knows anyway after its shared table
import sys,os
src=open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])),'../border-stops/estimate.py')).read();src=src[:src.index("j=te[:240];Yw,Ow=Y,O")];exec(src)
ho=XY(ll[org,0],ll[org,1]);xo=xs;nt=np.arange(len(tar))
def learn(tr,Y,O,radius=60,base=None):
    a=~(reg[org[tr]][:,None]==treg[None]);Yq=np.where(a,Y[tr],np.nan);C=np.full((len(tar),len(ob)),99,'f4');K=np.zeros_like(C)
    for g_ in range(len(ob)):
        z=np.flatnonzero(np.hypot(*(xt-xo[g_]).T)<130)
        if not len(z): continue
        d=Yq[:,z]-O[tr,g_][:,None];n_=np.isfinite(d).sum(0);c=np.nanmedian(d,0);K[z,g_]=np.nan_to_num(c);r=np.minimum(abs(d-c),60)
        C[z,g_]=np.where(n_>.6*np.isfinite(Yq[:,z]).sum(0),np.nan_to_num(np.nanmean(r,0),nan=99),99)
    return C,K
def est(C,K,O,q=None,two=False):
    sel=np.arange(len(ob)) if q is None else np.array(q);w1=sel[C[:,sel].argmin(1)];P=O[te][:,w1]+np.round(K[nt,w1]);return w1,P
def size(w1,K):
    o=np.lexsort((xt[:,1],xt[:,0]//6));u,i=np.unique(w1,return_inverse=True);c=np.clip(np.round(K[nt,w1]),-32000,32000).astype('i2');i=i.astype('i2')
    return len(lzma.compress(i[o].tobytes(),preset=9)),len(lzma.compress(c[o].tobytes(),preset=9)),len(u)
allt=np.flatnonzero(~te&alive);print('learning places',len(allt),'gates to choose from',len(ob))
for n_ in (20,40,80,165,330,645):
    tr=allt[np.linspace(0,len(allt)-1,n_).astype(int)];C,K=learn(tr,Y,O);w1,P=est(C,K,O);say(f'one gate, learnt from {n_} places',P,Yt,aw);print('   bytes gate, minutes, gates used',size(w1,K))
q=aw&(Yt<360)&np.isfinite(P);print('under 6 h right',(np.digitize(P,B)==np.digitize(Yt,B))[q].mean().round(3))
# the regression of section 22 at its best and both together: gate first, the patterns for what is left
P32,z32=model2(32,50,2);say('border stops, 32 patterns (section 19)',P32,Yt,aw);print('   bytes',z32)
both=np.where(np.isfinite(P),(P+P32)/2,P32);say('mean of the two',both,Yt,aw)
for t in (3,5,8,12):
    z=aw&np.isfinite(P)&np.isfinite(P32)&(abs(P-P32)<=t*np.maximum(P,60)/100)&(np.digitize(P,B)==np.digitize(P32,B));gd=(np.digitize(P,B)==np.digitize(Yt,B))
    print(f'both agree within {t}% and in the shade: {z.sum()/aw.sum():.0%} of tiles, right {gd[z].mean():.3f}; the rest right {gd[aw&~z].mean():.3f}')
# Sunday
Ys,Os=load('os',org[:240]);s=np.zeros(len(te),bool);s[:240]=True;Y0=Y.copy();O0=O.copy();Yd=np.full_like(Y,np.nan);Od=np.full_like(O,np.nan);Yd[:240]=Ys;Od[:240]=Os
w1,Pw=est(C,K,Od);say('Sunday with weekday gates and minutes',Pw,Yd[te],aw)
tr=np.flatnonzero(~te&alive&s);C2,K2=learn(tr,Yd,Od);Ksun=K2[nt,w1];say('Sunday, weekday gates, own minutes',Od[te][:,w1]+Ksun,Yd[te],aw);w2,P2=est(C2,K2,Od);say('Sunday, own gates and minutes',P2,Yd[te],aw)
np.savez('gate.npz',w1=w1,xy=xo)
