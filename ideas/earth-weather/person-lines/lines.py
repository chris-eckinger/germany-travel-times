# lines.py: one line per person ("within 5 hours on average"), like the lines of a weather ensemble. How ragged are they, and what does smoothing cost?
import numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from scipy.ndimage import gaussian_filter as gf,label
from lib import *
w=np.fromfile('residents.bin','<f4').astype(float);la=get('tiles.bin','latitude_e7',np.int32)/1e7;lo=get('tiles.bin','longitude_e7',np.int32)/1e7
P=[('Hamburg',53.553,10.0065,'#2a78d6'),('Cologne',50.943,6.959,'#eb6834'),('Leipzig',51.345,12.381,'#1baa7a')];LIM=300
km=1.5;x=((lo-5.6)*111.32*np.cos(np.radians(51))/km).astype(int);y=((la-47)*110.57/km).astype(int);H,Wd=y.max()+1,x.max()+1
g=lambda v:np.bincount(y*Wd+x,v,H*Wd).reshape(H,Wd)
ww=w+.5;fields={}
for s in (2,4,8,14):
    d=gf(g(ww),s/km);row=[]
    for i,p in enumerate(P):
        m=np.fromfile(f'm/c{i}','<f4');inn=(m<=LIM).astype(float);f=gf(g(ww*inn),s/km)/np.maximum(d,1e-9);land=d>d.max()*1e-7;fields[s,i]=np.where(land,f,0)
        b=(fields[s,i]>.5);n=label(b)[1];hole=label(~b)[1]-1;ok=b[y,x]==(inn>0);k=np.abs(np.hypot((la-p[1])*110.57,(lo-p[2])*70)-0)<1e9;row.append((n,hole,round(100*np.average(ok,weights=w),1),round(100*np.average(inn,weights=w),1)))
    allin=np.all([np.fromfile(f'm/c{i}','<f4')<=LIM for i in range(3)],0);al=np.all([fields[s,i]>.5 for i in range(3)],0)[y,x]
    print(f'smoothed over {s} km: pieces, holes, residents on the right side %, share inside %',row,'| all three: true',round(100*np.average(allin,weights=w),1),'found of them',round(100*w[allin&al].sum()/max(1,w[allin].sum())),'% wrongly inside',round(100*w[al&~allin].sum()/max(1,w[al].sum())),'%')
m=np.mean([np.fromfile(f'm/c{i}','<f4') for i in range(3)],0);fig,ax=plt.subplots(1,2,figsize=(12,8),facecolor='white')
for a,s in zip(ax,(2,8)):
    o=np.argsort(w);a.scatter(lo[o],la[o],c=np.clip(m[o],120,480),cmap='Greys_r',vmin=60,vmax=560,s=.5,linewidths=0,rasterized=True)
    X=5.6+(np.arange(Wd)+.5)*km/(111.32*np.cos(np.radians(51)));Y=47+(np.arange(H)+.5)*km/110.57
    for i,p in enumerate(P): a.contour(X,Y,fields[s,i],[.5],colors=[p[3]],linewidths=2 if s>4 else 1);a.plot(p[2],p[1],'o',ms=9,mfc=p[3],mec='white',mew=2);a.annotate(p[0],(p[2],p[1]),xytext=(8,6),textcoords='offset points',fontsize=10,color='#111',bbox=dict(fc='white',ec='none',alpha=.75,pad=1))
    a.set_aspect(1/np.cos(np.radians(51)));a.axis('off');a.set_xlim(5.6,15.2);a.set_ylim(47.2,55.1);a.set_title(f'lines smoothed over {s} km',loc='left',fontsize=11,color='#333')
fig.suptitle('One line per person: up to here within 5 hours on average (grey: average of the three, dark is quick)',x=.02,ha='left',fontsize=13);fig.subplots_adjust(left=.01,right=.99,top=.9,bottom=.01,wspace=.02);fig.savefig('lines.jpg',dpi=100,pil_kwargs={'quality':84})
