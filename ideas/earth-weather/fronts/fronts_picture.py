import numpy as np, json, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.collections import LineCollection
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
T=np.array(json.load(open('tiles.json')));z=np.load('fronts.npz');E,wall,mean,ok=z['E'],z['wall'],z['mean'],z['ok'];c=np.cos(np.radians(51))
XY=np.stack([T[:,1]*c,T[:,0]],1);m=(XY[E[:,0]]+XY[E[:,1]])/2;d=XY[E[:,1]]-XY[E[:,0]];n=np.stack([-d[:,1],d[:,0]],1)*.29
def lines(k): return np.stack([m[k]-n[k],m[k]+n[k]],1)
fig,ax=plt.subplots(1,2,figsize=(12,7.6),facecolor='white')
for a,v,lim,title in ((ax[0],wall,(4,8),'The better side changes with the starting place'),(ax[1],np.abs(mean),(35,60),'One side is always worse')):
    a.scatter(XY[:,0],XY[:,1],c='#efefef',s=2.2,marker='s',linewidths=0,rasterized=True)
    for l,h,col,wd in ((lim[0],lim[1],'#84b9f3',.9),(lim[1],1e9,'#0e3d7e',1.5)):
        k=ok&(v>=l)&(v<h);a.add_collection(LineCollection(lines(k),colors=col,linewidths=wd));a.plot([],[],color=col,lw=2,label=(f'{l} to {h} minutes' if h<1e8 else f'over {l} minutes'))
    a.set_xlim(5.6*c,15.3*c);a.set_ylim(47.1,55.2);a.set_aspect(1);a.axis('off');a.set_title(title,loc='left',fontsize=12);a.legend(loc='upper center',bbox_to_anchor=(.5,.02),ncol=2,frameon=False)
    # do they form lines? edges that touch another strong edge, against the same number of edges drawn at random
    def longest(k):
        q=np.round(lines(k).reshape(-1,2)/.012).astype(int);_,i=np.unique(q,axis=0,return_inverse=True);i=i.reshape(-1,2);g=coo_matrix((np.ones(len(i)),(i[:,0],i[:,1])),shape=(i.max()+1,)*2);_,l=connected_components(g,directed=False);b=np.bincount(l[i[:,0]]);b=b[b>0];return (b[b>=5].sum()/b.sum()).round(3),b.max()
    k=ok&(v>=lim[0]);rnd=np.zeros(len(E),bool);rnd[np.random.default_rng(1).choice(np.where(ok)[0],k.sum(),False)]=True;print(title,k.sum(),'in chains of 5+, longest',longest(k),'random',longest(rnd))
fig.subplots_adjust(left=.01,right=.99,top=.94,bottom=.06,wspace=.02);fig.savefig('fronts.jpg',dpi=110,pil_kwargs={'quality':85})
