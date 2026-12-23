# the mean as a time that no hour gives; how much the 3 o'clock limit matters; map of the last hour to leave
import numpy as np, json, warnings; warnings.simplefilter('ignore')
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.colors import ListedColormap, BoundaryNorm
T=np.array(json.load(open('tiles.json')));N=len(T);w=T[:,2];H=np.arange(6,22);bins=((120,240),(240,360),(360,480),(480,1000));res={b:np.zeros(3) for b in bins};lim={x:[] for x in (2,3,4,5)}
for k in range(24):
    X=np.fromfile(f'h{4*k}.bin',np.uint16).reshape(N,16).astype(float);m=X.mean(1);ok=(X<1440).all(1)&(m>30)&(w>0)
    near=(np.abs(X-m[:,None])<=np.maximum(10,.05*m)[:,None]).sum(1)
    for b in bins:
        z=ok&(m>=b[0])&(m<b[1]);res[b]+=[w[z].sum(),w[z&(near==0)].sum(),w[z&(near<=2)].sum()]
    for x in lim:
        late=X+H*60>=(24+x)*60;f=np.where(late.any(1),late.argmax(1),16);z=ok&(m>=240);lim[x].append((np.average(f[z],weights=w[z]),))
    if k==0:late0=np.where((X+H*60>=27*60).any(1),(X+H*60>=27*60).argmax(1),16)+6;ok0=(X<1440).all(1)
print('trip | no hour is within 5% (at least 10 min) of the mean | at most 2 of 16 hours are');[print(b,(v[1:]/v[0]).round(3)) for b,v in res.items()]
print('mean first late hour (hours after 6) by limit',{x:round(float(np.mean(v)),2) for x,v in lim.items()})
c=ListedColormap(['#0e3d7e','#1b64be','#338ced','#84b9f3','#cce3fd']);n=BoundaryNorm([0,14,16,18,20,30],5)
fig,ax=plt.subplots(figsize=(6.6,8.2),facecolor='white');ax.scatter(T[ok0,1],T[ok0,0],c=late0[ok0],cmap=c,norm=n,s=2.9,marker='s',linewidths=0,rasterized=True);ax.plot(8.6638,50.107,'o',ms=9,mfc='white',mec='#111',mew=2)
ax.set_xlim(5.6,15.3);ax.set_ylim(47.1,55.2);ax.set_aspect(1/np.cos(np.radians(51)));ax.axis('off');ax.set_title('From Frankfurt on a weekday: leave before …,\nor you only arrive after 3 in the morning',loc='left',fontsize=12,color='#222')
ax.legend([plt.Line2D([],[],marker='s',ls='',ms=9,color=c(i)) for i in range(5)],['before 14:00','14:00 or 15:00','16:00 or 17:00','18:00 or 19:00','20:00 or later'],loc='upper center',bbox_to_anchor=(.5,.01),ncol=3,frameon=False,fontsize=9,labelcolor='#444');fig.subplots_adjust(left=.02,right=.98,top=.92,bottom=.08);fig.savefig('last.jpg',dpi=110,pil_kwargs={'quality':85})
