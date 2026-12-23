import numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.colors import ListedColormap
from lib import *
w=np.fromfile('residents.bin','<f4');la=get('tiles.bin','latitude_e7',np.int32)/1e7;lo=get('tiles.bin','longitude_e7',np.int32)/1e7
C=['#c9c5bd','#cfe3fb','#8fbdf0','#3b86d8','#123f80'];lab=['nothing','before 20:00','20 or 21 h','22 or 23 h','after midnight'];cm=ListedColormap(C)
g=lambda k:np.digitize(np.load('last_'+k+'.npy'),[4,20,22,24]);G={'weekday':g('weekday'),'sunday':g('sunday')};k=w>0
def page(name,box,size,s,towns):
    fig,ax=plt.subplots(1,2,figsize=size,facecolor='white')
    for x,(d,t) in zip(ax,(('weekday','Monday to Thursday'),('sunday','Sunday'))):
        i=np.where(k&(la>box[0])&(la<box[1])&(lo>box[2])&(lo<box[3]))[0];i=i[np.argsort(w[i])]
        x.scatter(lo[i],la[i],c=G[d][i],cmap=cm,vmin=-.5,vmax=4.5,s=s,marker='h',linewidths=0,rasterized=True);x.set_xlim(box[2],box[3]);x.set_ylim(box[0],box[1]);x.set_aspect(1/np.cos(np.radians((box[0]+box[1])/2)));x.axis('off');x.set_title(t,loc='left',fontsize=12,color='#222')
        for n,a,b in towns: x.annotate(n,(b,a),fontsize=9,color='#111',ha='center',bbox=dict(fc='white',ec='none',alpha=.75,pad=1))
    fig.legend([plt.Line2D([],[],marker='h',ls='',ms=10,color=c) for c in C],lab,loc='lower center',ncol=5,frameon=False,fontsize=10,labelcolor='#333');fig.suptitle('The last bus or train arrives within 15 minutes’ walk …',x=.02,ha='left',fontsize=14,color='#111');fig.subplots_adjust(left=.01,right=.99,top=.88,bottom=.07,wspace=.02);fig.savefig(name,dpi=110,pil_kwargs={'quality':84})
page('germany.jpg',(47.2,55.1,5.8,15.1),(11,7.6),.5,[])
page('goettingen.jpg',(51.05,51.95,9.1,10.7),(11,6),9,[('Göttingen',51.534,9.93),('Kassel',51.315,9.49),('Nordhausen',51.505,10.79-.15),('Northeim',51.706,10.0),('Duderstadt',51.513,10.26)])
