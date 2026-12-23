import numpy as np,json,os
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
W=os.environ['WORK']+'/';k=json.load(open(W+'ad/cities.json'));P=np.load(W+'eu/places.npz',allow_pickle=True);la,lo=P['la'],P['lo'];n=len(la)
R=np.concatenate([np.loadtxt(W+f'ad/c{i}.txt') for i in range(4)]);M=np.full((n,len(k)),np.inf);M[R[:,1].astype(int),R[:,0].astype(int)]=R[:,2]
M[:,[i for i,x in enumerate(k) if x[1] in('Bexley','Sutton','Dagenham','Enfield Town','Saint Peters','Sutton Coldfield')]]=np.inf
o=np.argsort(M,1);t1=M[np.arange(n),o[:,0]];ok=t1<=120
# neighbours: cities that are first and second somewhere; greedy colours
col=np.array([[42,120,214],[235,104,52],[27,175,122],[237,161,0],[74,58,167],[232,123,164]])/255
nb={i:set() for i in range(len(k))}
for j in np.flatnonzero(ok):
    for x in o[j,1:3]:
        if M[j,x]<t1[j]+60:nb[o[j,0]].add(x);nb[x].add(o[j,0])
xy=np.array([(x[4]*111.2,x[5]*68) for x in k])
for i in range(len(k)):
    for x in np.argsort(np.hypot(*(xy-xy[i]).T))[1:5]:nb[i].add(x);nb[x].add(i)
c=np.full(len(k),-1)
for i in np.argsort(-np.bincount(o[ok,0],minlength=len(k))):
    u=np.array([sum(c[x]==h for x in nb[i]) for h in range(6)]);w=np.array([(c==h).sum() for h in range(6)]);c[i]=np.lexsort((w,u))[0]
w=np.exp(-(M-t1[:,None])/12);w[~np.isfinite(w)]=0;w/=np.maximum(w.sum(1,keepdims=True),1e-9);rgb=w@col[c]
fade=np.clip((t1-45)/90,0,.7)[:,None];rgb=rgb*(1-fade)+.985*fade
fig,ax=plt.subplots(figsize=(9,10.2),dpi=200);fig.patch.set_facecolor('#fcfcfb');ax.set_facecolor('#fcfcfb')
ax.scatter(lo[~ok],la[~ok],s=9,marker='s',c='#e9e8e4',lw=0);ax.scatter(lo[ok],la[ok],s=27,marker='s',c=np.clip(rgb[ok],0,1),lw=0)
ax.set_xlim(5.2,15.3);ax.set_ylim(47.2,55.1);ax.set_aspect(1/np.cos(np.radians(51)));ax.axis('off')
for x in sorted(k,reverse=True):
    if x[0]>2.4e5 and 5.4<x[5]<15 and 47.3<x[4]<55:
        if x[1] in('Bochum','Wuppertal','Essen','Duisburg','Gelsenkirchen','Bonn','Mannheim','Mönchengladbach','Wiesbaden','Hoofddorp'):continue
        ax.plot(x[5],x[4],'o',ms=3.2,mfc='#0b0b0b',mec='white',mew=.7);t=ax.text(x[5]+.07,x[4]+.04,x[1].replace('Munich','München').replace(' am Main',''),fontsize=7.5,color='#0b0b0b')
        import matplotlib.patheffects as pe;t.set_path_effects([pe.withStroke(linewidth=2,foreground='white')])
fig.text(.05,.965,'Which big city is quickest to reach?',fontsize=15,weight='bold',color='#0b0b0b')
fig.text(.05,.943,'By public transport on a weekday, cities of 100,000 people or more. One colour per city (colours repeat). Mixed colour: two cities are',fontsize=8.3,color='#52514e')
fig.text(.05,.927,'about as quick. Paler: longer journey. Grey: none within two hours.',fontsize=8.3,color='#52514e')
fig.subplots_adjust(0.02,.01,.98,.915);fig.savefig(W+'ad/cities.png');
