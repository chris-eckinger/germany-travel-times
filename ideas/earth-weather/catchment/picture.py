# picture.py WORK : which main station does a home hang on? One colour per main station ("Hbf")
import sys,os
src=open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])),'../border-stops/estimate.py')).read();src=src[:src.index("j=te[:240];Yw,Ow=Y,O")];exec(src)
m=np.load(S+'/upd/four/rep/m.npz',allow_pickle=True);cnt=m['cnt'][:,:nA].sum(0);nm=m['names'][:nA].astype(str);xy=XY(ll[:,0],ll[:,1])
c=[i for i in np.flatnonzero(cnt>0) if any(k in nm[i] for k in('Hbf','Hauptbahnhof'))];c=sorted(c,key=lambda i:-cnt[i]);G=[]
for i in c:
    if all(np.hypot(*(xy[i]-xy[j]))>6 for j in G) and 47.2<ll[i,0]<55.1 and 5.9<ll[i,1]<15.1: G.append(i)
G=np.array(G);TG=np.full((900,len(G)),np.nan,'f4')
for f,o0,num in (('ob',0,240),('oc',240,660)):
    ds=[np.memmap(f'{f}_{p}','<f4','r').reshape(-1,nA,2) for p in range(4)]
    for k in range(num): v=np.array(ds[k%4][k//4][:,0])[G];TG[o0+k]=np.where(v>=0,v,np.nan)
ho=xy[org];tr=np.flatnonzero(alive)[::3];C=np.full((len(tar),len(G)),99.,'f4');K=np.zeros_like(C);far=np.hypot(ho[tr,0][:,None]-xt[:,0],ho[tr,1][:,None]-xt[:,1])>60;Yq=np.where(far,Y[tr],np.nan);D=np.full_like(C,999)
for g_ in range(len(G)):
    dist=np.hypot(*(xt-xy[G[g_]]).T);D[:,g_]=dist;z=np.flatnonzero(dist<120);d=Yq[:,z]-TG[tr,g_][:,None];k=np.nanmedian(d,0);K[z,g_]=k;C[z,g_]=np.nan_to_num(np.nanmean(np.minimum(abs(d-k),60),0),nan=99)
b=C.argmin(1);nr=D.argmin(1);w=pop[tar];print('main stations',len(G),'home hangs on the nearest one:',(b==nr).mean().round(3),'by residents',np.average(b==nr,weights=w).round(3),'second choice nearly as good (within 1 min)',(np.sort(C,1)[:,1]-np.sort(C,1)[:,0]<1).mean().round(2))
sh=np.bincount(b,w,len(G))/w.sum();ar=np.bincount(b,minlength=len(G))/len(b);o=np.argsort(-ar)[:12];print([(nm[G[i]],f'{ar[i]:.1%} of tiles',f'{sh[i]:.1%} of residents') for i in o])
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
t=cKDTree(xt);al=np.flatnonzero(np.diff(ao)>0)[::8];xa=XY(la[al],lo[al]);ia=b[t.query(xa)[1]]
# colours: neighbours differ (greedy over 6)
P6=['#4e79a7','#f1a340','#59a14f','#b07aa1','#9c755f','#76b7b2'];pr=t.query(xa[::20],k=2);nb={i:set() for i in range(len(G))}
for a,bb in t.query_pairs(9): 
    if b[a]!=b[bb]: nb[b[a]].add(b[bb]);nb[b[bb]].add(b[a])
col={}
for i in sorted(nb,key=lambda i:-len(nb[i])): u=[sum(col.get(j)==c for j in nb[i]) for c in range(6)];col[i]=int(np.argmin(u))
fig,ax=plt.subplots(figsize=(8,10),dpi=130);ax.scatter(lo[al],la[al],c=[P6[col[i]] for i in ia],s=1.1,lw=0,marker='s');u=np.flatnonzero(ar>.006);ax.plot(ll[G[np.unique(b)],1],ll[G[np.unique(b)],0],'k.',ms=3)
import re
put=[]
for i in sorted(u,key=lambda i:-ar[i]):
    n_=re.sub(r'\(.*?\)?$|S\+U |[,/].*$|-Klett.*$|Hauptbahnhof.*|Hbf.*','',nm[G[i]]).strip(' ,-(');p=ll[G[i]]
    if nm[G[i]].startswith('Hauptbahnhof'): n_='München'
    if 'Klett' in nm[G[i]]: n_='Stuttgart'
    if not n_ or any(abs(p[0]-q[0])<.22 and abs(p[1]-q[1])<.95 for q in put): continue
    put.append(p);ax.annotate(n_,(p[1],p[0]),fontsize=7,ha='center',va='bottom',bbox=dict(fc='w',ec='none',alpha=.65,pad=.6))
ax.set_aspect(1.55);ax.axis('off');ax.set_title('Which main station does each home hang on?\n(for trips from more than 60 km away, Mon-Thu, 6 to 20 h)',fontsize=11);fig.savefig('basins.png',bbox_inches='tight')
