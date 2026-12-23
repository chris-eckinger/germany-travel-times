# four maps: time, against the usual for the distance, the place's own fixed part, what is left
import numpy as np, json, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.colors import ListedColormap, BoundaryNorm; import sys
z=np.load('left.npz');T,d,t,n,L=z['T'],z['d'],z['t'],z['n'],z['L'];P=json.load(open('places.json'));k=int(sys.argv[1]);name=sys.argv[2]
others=[i for i in range(len(P)) if i!=k];X=L[others];p=np.zeros(len(others));s=np.zeros(L.shape[1])
import warnings; warnings.simplefilter('ignore')
for _ in range(8): p=np.nanmean(X-s,axis=1);s=np.nan_to_num(np.nanmean(X-p[:,None],axis=0));s-=s.mean()
own=np.log(t[k]/n[k]); own[d[k]<=15]=np.nan; rest=own-np.nanmean(own-s)-s
seq=ListedColormap(['#cce3fd','#9dc8f7','#6aabf1','#338ced','#2370cd','#1757ac','#0e3d7e']);sn=BoundaryNorm([0,60,120,180,240,300,420,2000],7)
div=ListedColormap(['#0e3d7e','#2370cd','#84b9f3','#e4e4e4','#f0a3a3','#dc3c3d','#8c1f20']);dn=BoundaryNorm([-900,-30,-20,-10,10,20,30,900],7)
pc=lambda x:100*(np.exp(x)-1)
fig,ax=plt.subplots(2,2,figsize=(11,13.4),facecolor='white');data=[(t[k],seq,sn,f'1. Travel time from {name}',['under 1 h','1–2','2–3','3–4','4–5','5–7','over 7 h']),(pc(own),div,dn,'2. Compared with the usual time for this distance',None),(pc(s),div,dn,'3. The place itself: how it does from 47 other places',None),(pc(rest),div,dn,f'4. What is left: special to {name}',None)]
names=['over 30% quicker','20–30%','10–20%','about usual','10–20%','20–30%','over 30% slower']
for a,(v,c,m,title,lab) in zip(ax.flat,data):
    f=np.isfinite(v);a.scatter(T[f,1],T[f,0],c=v[f],cmap=c,norm=m,s=2.3,marker='s',linewidths=0,rasterized=True)
    a.plot(P[k][2],P[k][1],'o',ms=9,mfc='white',mec='#111',mew=2);a.set_xlim(5.6,15.3);a.set_ylim(47.1,55.2);a.set_aspect(1/np.cos(np.radians(51)));a.axis('off');a.set_title(title,loc='left',fontsize=12,color='#222')
    h=[plt.Line2D([],[],marker='s',ls='',ms=8,color=c(i)) for i in range(7)];a.legend(h,lab or names,loc='upper center',bbox_to_anchor=(.5,.01),ncol=4,fontsize=8.5,frameon=False,handletextpad=.2,columnspacing=1,labelcolor='#444')
fig.subplots_adjust(left=.02,right=.98,top=.96,bottom=.06,hspace=.16,wspace=.03);fig.savefig(sys.argv[3],dpi=100,pil_kwargs={'quality':85})
w=T[:,2];c=np.isfinite(own);print(name,'own vs fixed part r=',np.corrcoef(own[c],s[c])[0,1].round(2),'spread',np.nanstd(own).round(3),'left',np.nanstd(rest).round(3))
