# basins.py WORK : every home drains through one station. time(tile) = time(station) + a constant. How many stations does Germany need?
import sys,os
src=open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])),'../border-stops/estimate.py')).read();src=src[:src.index("j=te[:240];Yw,Ow=Y,O")];exec(src)
m=np.load(S+'/upd/four/rep/m.npz',allow_pickle=True);cnt=m['cnt'][:,:nA].sum(0);nm=m['names'][:nA];xy=XY(ll[:,0],ll[:,1])
G=[];tree=set()
for s in np.argsort(-cnt):      # busiest stations, at least 4 km apart
    c=(int(xy[s,0]//4),int(xy[s,1]//4))
    if any((c[0]+a,c[1]+b) in tree for a in(-1,0,1) for b in(-1,0,1)): continue
    tree.add(c);G.append(s)
    if len(G)==2500: break
G=np.array(G);n1=240;TG=np.full((len(org),len(G)),np.nan,'f4')
for f,o0,num in (('ob',0,240),('oc',240,660)):
    ds=[np.memmap(f'{f}_{p}','<f4','r').reshape(-1,nA,2) for p in range(4)]
    for k in range(num): v=np.array(ds[k%4][k//4][:,0])[G];TG[o0+k]=np.where(v>=0,v,np.nan)
ho=xy[org];tr=np.flatnonzero(~te&alive);tr=tr[::5];far=np.hypot(ho[tr,0][:,None]-xt[:,0],ho[tr,1][:,None]-xt[:,1])>60;print('stations',len(G),'learning places',len(tr))
Cst=np.full((len(tar),len(G)),60,'f4');Con=np.zeros((len(tar),len(G)),'f4');Yq=np.where(far,Y[tr],np.nan)
for g_ in range(len(G)):
    z=np.flatnonzero(np.hypot(*(xt-xy[G[g_]]).T)<150);d=Yq[:,z]-TG[tr,g_][:,None];c=np.nanmedian(d,0);Con[z,g_]=c;Cst[z,g_]=np.nan_to_num(np.nanmean(np.minimum(abs(d-c),60),0),nan=60)
fe=np.hypot(ho[te,0][:,None]-xt[:,0],ho[te,1][:,None]-xt[:,1])>60
best=np.full(len(tar),60.,'f4');pick=[];zs=(50,100,200,400,800,1600)
def judge(sel):
    q=np.array(sel);w1=q[Cst[:,q].argmin(1)];P=TG[te][:,w1]+Con[np.arange(len(tar)),w1];C2=Cst.copy()[:,q];C2[np.arange(len(tar)),Cst[:,q].argmin(1)]=99;w2=q[C2.argmin(1)];P2=np.minimum(P,TG[te][:,w2]+Con[np.arange(len(tar)),w2]+0)
    return w1,P,P2
while len(pick)<800:
    gain=np.zeros(len(G),'f4')
    for a in range(0,len(tar),4000): gain+=np.maximum(best[a:a+4000,None]-Cst[a:a+4000],0).sum(0)
    # take several far apart at once when many are already chosen
    o=np.argsort(-gain);new=[]
    for g_ in o[:200]:
        if len(new)>=max(1,len(pick)//25): break
        if all(np.hypot(*(xy[G[g_]]-xy[G[h]]))>120 for h in new): new.append(g_)
    for g_ in new: best=np.minimum(best,Cst[:,g_])
    b4=len(pick);pick+=new
    for z in zs:
        if b4<z<=len(pick):
            w1,P,P2=judge(pick[:z]);say(f'{z} stations, one each, over 60 km',P,Yt,fe);say(f'{z} stations, one each, other regions',P,Yt,aw);np.save(f'basin{z}.npy',w1)
w1,P,P2=judge(range(len(G)));say('all 2500, over 60 km',P,Yt,fe)
w=pop[tar];w1=np.load('basin50.npy');sh=np.bincount(w1,w,len(G))/w.sum();o=np.argsort(-sh)[:12];print('largest of 50, share of residents:',[(str(nm[G[i]]),round(float(sh[i]),3)) for i in o])
near=np.argmin(np.hypot(xt[:,0][:,None]-xy[G[pick[:50]],0],xt[:,1][:,None]-xy[G[pick[:50]],1]),1);print('drains to the nearest of the 50:',(np.array(pick[:50])[near]==w1).mean().round(3))
np.savez('basin.npz',G=G,pick=np.array(pick),names=nm[G].astype(str))
