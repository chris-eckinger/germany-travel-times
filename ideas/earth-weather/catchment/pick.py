# pick.py WORK learn|table : draws the places (300, one in five judged) / chooses the table's stations from their results (ob)
import sys,warnings,numpy as np
warnings.filterwarnings('ignore');W,what=sys.argv[1:3];m=np.load(W+'/net.npz');cnt,xyz,land=m['cnt'],m['xyz'],m['land'];N=len(cnt);rng=np.random.default_rng(11)
if what=='learn':
    q=np.sqrt(cnt);o=np.r_[[rng.choice(N,150,replace=False,p=q*(land==i)/(q*(land==i)).sum()) for i in(0,1)]].T.ravel();o.astype('<i4').tofile(W+'/orig');np.zeros(N,'u1').tofile(W+'/reg');sys.exit()
exec(open(sys.argv[0].replace('pick.py','tiles.py')).read())
G=[];seen=set()
for s in np.argsort(-cnt):
    c=tuple((xyz[s]//4).astype(int))
    if cnt[s]<4 or any((c[0]+a,c[1]+b,c[2]+d) in seen for a in(-1,0,1) for b in(-1,0,1) for d in(-1,0,1)): continue
    seen.add(c);G.append(s)
    if len(G)==4000: break
G=np.array(G);org=np.fromfile(W+'/orig','<i4');T,Y=read('ob',org,G);tr=np.arange(len(org))%5!=0;tr[::1]&=np.isfinite(Y).mean(1)>.3
far=np.linalg.norm(xyz[org[tr]][:,None]-xt[None],axis=2)>60;Yq=np.where(far,Y[tr],np.nan);C=np.full((len(xt),len(G)),60,'f4')
for g in range(len(G)):
    z=np.flatnonzero(np.linalg.norm(xt-xyz[G[g]],axis=1)<150)
    if len(z): d=Yq[:,z]-T[tr,g][:,None];d=d-np.nanmedian(d,0);C[z,g]=np.nan_to_num(np.where(np.isfinite(d).sum(0)>.6*np.isfinite(Yq[:,z]).sum(0),np.nanmean(np.minimum(abs(d),60),0),60),nan=60)
best=np.full(len(xt),60.,'f4');pick=[]
while len(pick)<800:
    o=np.argsort(-np.maximum(best[:,None]-C,0).sum(0));new=[]
    for g in o[:200]:
        if len(new)>=max(1,len(pick)//25): break
        if all(np.linalg.norm(xyz[G[g]]-xyz[G[h]])>120 for h in new): new.append(g)
    for g in new: best=np.minimum(best,C[:,g])
    pick+=new
pick=G[np.array(pick[:800])];pick.astype('<i4').tofile(W+'/orig_g');print('candidates',len(G),'chosen in the second country',land[pick].mean().round(2),'of the first 200',land[pick[:200]].mean().round(2),[str(x) for x in m['names'][pick[:12]]])
