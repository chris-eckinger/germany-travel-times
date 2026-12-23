import os  # WORK: folder with the inputs named in the README
import json,numpy as np,shapely,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection
from matplotlib.colors import LinearSegmentedColormap
W=os.environ['WORK']+'/';M=np.load(W+'bar/map.npz');z,E=M['z']*100,M['E'];K=np.cos(np.radians(51))*111.32
N=json.load(open(W+'bar/geo/NUTS_RG_01M_2024_4326_LEVL_3.geojson'))
def outline(sel,c,w,ax,al=1):
    L=[]
    for f in N['features']:
        if sel(f):
            g=shapely.geometry.shape(f['geometry'])
            for q in getattr(g,'geoms',[g]):
                a=np.array(q.exterior.coords)
                if len(a)>30:L.append(np.c_[a[:,0]*K,a[:,1]*111.2])
    ax.add_collection(LineCollection(L,colors=c,linewidths=w,alpha=al))
fig,ax=plt.subplots(1,2,figsize=(15,10.2),facecolor='white')
cm=LinearSegmentedColormap.from_list('b',['#dbe8f8','#257de0','#0b2f5c'])
de=lambda f:f['properties']['CNTR_CODE']=='DE'
G=shapely.union_all([shapely.geometry.shape(f['geometry']) for f in N['features'] if de(f)]);mid=E.mean(1);ins=shapely.contains_xy(G.buffer(.02),mid[:,0]/K,mid[:,1]/111.2)
o=ins&np.isfinite(z)&(z>4);k=np.flatnonzero(o)[np.argsort(z[o])]
for a,cty in zip(ax,(0,1)):
    outline(de,'#d9d9d9' if not cty else '#e76624',.4 if not cty else .7,a)
    if not cty: a.add_collection(LineCollection(E[k],array=z[k],cmap=cm,clim=(4,30),linewidths=np.clip(z[k]/12,.4,2.6)))
    a.set_aspect('equal');a.autoscale();a.axis('off')
ax[0].set_title('Hidden borders worked out from travel times alone\n(darker and thicker: crossing costs more time than the distance explains)',fontsize=11,loc='left',color='#191919');ax[1].set_title('For comparison: the borders of the districts',fontsize=11,loc='left',color='#191919')
sm=plt.cm.ScalarMappable(cmap=cm,norm=plt.Normalize(4,30));cb=fig.colorbar(sm,ax=ax[0],shrink=.35,pad=0);cb.set_label('extra travel time, %',color='#666666');cb.outline.set_visible(False)
plt.savefig(W+'bar/map.png',dpi=100,bbox_inches='tight')
