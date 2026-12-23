import sys,numpy as np
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
from matplotlib.colors import ListedColormap,BoundaryNorm
from matplotlib.patches import Patch
S=sys.argv[1];sys.path.insert(0,S+'/season');from lib import get
la=get('tiles.bin','latitude_e7','<i4')/1e7;lo=get('tiles.bin','longitude_e7','<i4')/1e7;C=['#e9e7e2','#b7d3f6','#6da7ec','#2a78d6','#104281'];L=['under 10 minutes','10 to 30','30 to 60','1 to 2 hours','over 2 hours']
P=[int(l.split()[0]) for l in open('city.txt')];fig,ax=plt.subplots(1,3,figsize=(15,7.4),facecolor='#fcfcfb')
for x,(j,n) in zip(ax,((0,'Frankfurt'),(1,'Berlin'),(5,'Cologne'))):
    a=np.fromfile(f'LCa/{j}','<f4');b=np.fromfile(f'LCb/{j}','<f4');k=(a<1440)&(b<1440);H=lambda v:np.histogram2d(la[k],lo[k],bins=[500,380],range=[[47.2,55.1],[5.8,15.1]],weights=v)[0];g=np.where(H(np.ones(k.sum()))>0,H((b-a)[k])/np.maximum(H(np.ones(k.sum())),1),np.nan)
    x.imshow(g,origin='lower',extent=[5.8,15.1,47.2,55.1],aspect=1/np.cos(np.radians(51)),cmap=ListedColormap(C),norm=BoundaryNorm([-1,10,30,60,120,1e5],5),interpolation='nearest');p=P[j];x.plot(lo[p],la[p],'o',ms=8,mfc='#0b0b0b',mec='white',mew=2);t=np.linspace(0,2*np.pi,200);x.plot(lo[p]+100/111.32/np.cos(np.radians(la[p]))*np.cos(t),la[p]+100/110.57*np.sin(t),color='#0b0b0b',lw=1.1,ls=(0,(4,3)));x.set_xlim(5.8,15.1);x.set_ylim(47.2,55.1);x.axis('off');x.set_title('from '+n,fontsize=14,color='#0b0b0b')
fig.legend(handles=[Patch(color=c,label=l) for c,l in zip(C,L)],ncol=5,loc='lower center',frameon=False,fontsize=12,labelcolor='#52514e');fig.suptitle('How much longer it takes with the D-Ticket than with all trains (dashed: 100 km)',fontsize=16,color='#0b0b0b');fig.subplots_adjust(.01,.07,.99,.89,.02);fig.savefig('ticket.jpg',dpi=110,pil_kwargs=dict(quality=85))
