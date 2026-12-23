import json,numpy as np,shapely,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt,duckdb
from matplotlib.collections import LineCollection
from matplotlib.colors import LinearSegmentedColormap,BoundaryNorm
import sys;G,M,W=sys.argv[1:4]  # database, county borders (geojson), working folder
K=np.cos(np.radians(51))*111.32
z=np.load('places.npz');C=np.fromfile(W+'c.bin',np.int32).reshape(-1,7)
db=duckdb.connect(G,read_only=True)
S=db.execute("select stop_lat::double,stop_lon::double from (select x s from (select departure_station_id x from service_day_hops where kind='weekday' union select arrival_station_id from service_day_hops where kind='weekday') join stops on stop_id=x group by 1 order by 1) join stops on stop_id=s order by s").fetchall();S=np.array(S)
N=json.load(open(M))
cm=LinearSegmentedColormap.from_list('b',['#dbe8f8','#257de0','#0b2f5c'])
fig,ax=plt.subplots(1,2,figsize=(13,6.6),facecolor='white')
for a,(f,l,name) in zip(ax,[('m15',22188,'Regional train RB15 (agilis)'),('m12',14139,'Regional train RS12 (SWEG)')]):
    D=np.loadtxt(W+f'{f}.txt');o=D[:,0].astype(int);x,y=z['lo'][o]*K,z['la'][o]*111.2;gain=D[:,2]-D[:,1]
    print(name,'places',len(o),'over 5 min',(gain>5).sum(),'over 20',(gain>20).sum(),'max',gain.max(),'without a stop of the line but over 5:',((gain>5)&(D[:,3]==0)).sum())
    L=[]
    for g in N['features']:
        for q in getattr((h:=shapely.geometry.shape(g['geometry'])),'geoms',[h]):
            c=np.array(q.exterior.coords)
            if (abs(c[:,0]*K-x.mean())<120).any() and (abs(c[:,1]*111.2-y.mean())<120).any():L.append(np.c_[c[:,0]*K,c[:,1]*111.2])
    a.add_collection(LineCollection(L,colors='#d9d9d9',linewidths=.6))
    e=np.unique(C[C[:,5]==l][:,2:4],axis=0);P=np.c_[S[:,1]*K,S[:,0]*111.2]
    a.add_collection(LineCollection(np.stack([P[e[:,0]],P[e[:,1]]],1),colors='#191919',linewidths=1.6,zorder=2))
    m=a.scatter(x,y,c=np.maximum(gain,0),cmap=cm,norm=BoundaryNorm([0,1,5,10,20,40,80],256),s=34,edgecolors='white',linewidths=.5,zorder=3)
    a.set_xlim(x.min()-3,x.max()+3);a.set_ylim(y.min()-3,y.max()+3);a.set_aspect('equal');a.axis('off');a.set_title(name+' missing for a day',loc='left',fontsize=11,color='#191919')
cb=fig.colorbar(m,ax=ax,shrink=.5,pad=.01);cb.set_label('minutes longer per journey, on average',color='#666666');cb.outline.set_visible(False)
plt.savefig(W+'map.png',dpi=95,bbox_inches='tight')
