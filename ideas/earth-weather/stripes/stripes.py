# stripes.py WORK : a place as stripes. All residents of Germany in the order of their time from the place, in the colours of the map; the width of a colour is the share of residents. Draws stripes.png
from data import *
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt;from matplotlib.colors import to_rgb,to_hex
R=[(0,30,[15],"#a5e68c","#1f7a2c"),(30,60,[40,50],"#9ccdf7","#0a2f6e"),(60,120,[90],"#ffe58f","#d47800"),(120,360,[180,240,300],"#ffbdb3","#42000b"),(360,1440,[480,720,1080],"#dcc6f7","#2c0a58")]
B,C=[],[]
for a,b,m,p,q in R:
    e=[a,*m,b];n=len(e)-1
    for i in range(n): f=i/(n-1);B.append(e[i+1]);C.append(to_hex((1-f)*np.array(to_rgb(p))+f*np.array(to_rgb(q))))
C.append('#8a6d5b');P=pop[has];res=[]
for k in range(len(city)): y=np.nan_to_num(tiles(k),nan=9999);res.append(np.bincount(np.digitize(y,B),P,len(C))/P.sum());o_=np.argsort(y);cum=np.cumsum(P[o_])/P.sum();print(f'{short[k]:12} within 1 h {res[-1][:5].sum():.1%}, 2 h {res[-1][:7].sum():.1%}, 4 h {res[-1][:9].sum():.1%}; half of Germany in {y[o_][np.searchsorted(cum,.5)]/60:.1f} h')
res=np.array(res);od=np.argsort(-res[:,:9].sum(1));fig,ax=plt.subplots(figsize=(8,8.2),dpi=130)
for r,k in enumerate(od):
    x=0
    for j,w in enumerate(res[k]): ax.barh(r,w,left=x,height=.82,color=C[j],lw=0);x+=w
    ax.text(-.01,r,short[k],ha='right',va='center',fontsize=10,color='#0b0b0b')
ax.set_ylim(len(od)-.4,-1);ax.set_xlim(0,1);ax.set_yticks([]);ax.set_xticks([0,.25,.5,.75,1],['nobody','a quarter','half of all residents','three quarters','all']);ax.tick_params(length=0,colors='#52514e',labelsize=9)
for s in ax.spines.values(): s.set_visible(False)
for v in (.25,.5,.75): ax.axvline(v,c='#ffffff',lw=1)
from matplotlib.patches import Patch
fig.legend(handles=[Patch(color=C[i],label=l) for i,l in ((1,'up to ½ h'),(3,'½ to 1 h'),(5,'1 to 2 h'),(7,'2 to 4 h'),(9,'4 to 6 h'),(11,'6 to 24 h'))],ncol=6,loc='lower center',frameon=False,fontsize=8.5,bbox_to_anchor=(.52,.0));ax.set_title('How far away is Germany? Residents by travel time from the main station',loc='left',fontsize=11.5);plt.savefig('stripes.png',bbox_inches='tight',facecolor='#fcfcfb')
