import os
from stops import *
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
def dist(s,r,k=5):
    pick=[]
    for i in np.argsort(s,kind='stable'):
        if all(np.hypot(*(P[i]-P[j]))>r for j in pick):pick.append(i)
        if len(pick)==k:break
    return np.array(pick)
R={}
for a,b in itertools.combinations(H,2):
    if not 40000<np.hypot(*(city(*H[a])-city(*H[b])))<230000:continue
    s=np.maximum(T[a],T[b])+.25*np.minimum(T[a],T[b]);good=np.flatnonzero(s<=s.min()*1.15)
    L={'plain':np.argsort(s,kind='stable')[:5],'2 km':dist(s,2000),'5 km':dist(s,5000),'10 km':dist(s,10000),'15 min':lists(s,5)[1]}
    for n,l in L.items():
        tm=np.array([t(small,P[i]) for i in l]);pair=[tm[x][l[y]] for x in range(5) for y in range(5) if x<y]
        R.setdefault(n,[]).append((np.min(pair),(tm.min(0)[good]<=15).mean(),s[l].mean()/s.min()-1,np.median([np.hypot(*(P[l[x]]-P[l[y]]))/1000 for x in range(5) for y in range(5) if x<y])))
print('rule: nearest two on the list min | good places within 15 min of a listed one | worse than best | km apart')
for n,v in R.items():print(n,np.round(np.median(v,0),2),np.round(np.mean(v,0),2))
a,b='Hannover','Hamburg';s=np.maximum(T[a],T[b])+.25*np.minimum(T[a],T[b]);pl=np.argsort(s,kind='stable')[:8];pi=dist(s,5000,8)
fig,ax=plt.subplots(1,2,figsize=(9,6.4),dpi=200,sharex=True,sharey=True);fig.patch.set_facecolor('#fcfcfb')
w=(P[:,0]>P[pi,0].min()-3e4)&(P[:,0]<P[pi,0].max()+3e4)&(P[:,1]>P[pi,1].min()-2e4)&(P[:,1]<P[pi,1].max()+2e4)
from matplotlib.colors import LinearSegmentedColormap as M
cm=M.from_list('b',['#104281','#2a78d6','#9ec5f4','#ecebe6'])
for x,l,h in zip(ax,(pl,pi),('The eight best stops','The same, none within 5 km of a better one')):
    x.scatter(P[w,0],P[w,1],c=s[w],cmap=cm,vmin=s.min(),vmax=s.min()*2,s=2,lw=0);x.set_aspect('equal');x.axis('off');fig.text(.06 if x is ax[0] else .545,.865,h,fontsize=10.5,color='#0b0b0b')
    x.scatter(P[l,0],P[l,1],s=34,color='#eb6834',edgecolor='white',lw=1.2,zorder=3)
    for n,i in enumerate(l):print(h[:8],n+1,N[i],round(float(T[a][i])),round(float(T[b][i])))
def lab(x,i,txt,dx=6,dy=4,ha='left'):x.annotate(txt,P[i],xytext=(dx,dy),textcoords='offset points',fontsize=8.5,ha=ha,color='#0b0b0b',bbox=dict(fc='#fcfcfb',ec='none',alpha=.8,pad=.8),zorder=4)
lab(ax[0],pl[0],'seven around Hannover\'s main station',-20,-16);lab(ax[0],pl[1],'Lüneburg')
short=['Hannover','Lüneburg','Uelzen','Hamburg','Harburg','Celle','Winsen','Hannover-Südstadt']
for n,i in enumerate(pi):lab(ax[1],i,f'{n+1} '+(N[i].replace(' Hauptbahnhof','').replace('Hamburg, ','').replace(' Bahnhof','').replace('(Luhe)','')),6,-13 if n==0 else 4)
fig.text(.03,.955,'Where to live between Hannover and Hamburg?',fontsize=13,weight='bold',color='#0b0b0b')
fig.text(.03,.925,'Every stop, public transport on a weekday. Darker: better for both (the longer journey counts most).',fontsize=9,color='#52514e')
fig.subplots_adjust(left=.02,right=.98,top=.88,bottom=.02,wspace=.03);fig.savefig(W+'pk/between.png')
