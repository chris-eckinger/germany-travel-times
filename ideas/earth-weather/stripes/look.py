# look.py : the map's colours and one way to draw stripes, for draw_lands.py
import textwrap,numpy as np,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt;from matplotlib.colors import to_rgb,to_hex;from matplotlib.patches import Patch
R=[(0,30,[15],"#a5e68c","#1f7a2c"),(30,60,[40,50],"#9ccdf7","#0a2f6e"),(60,120,[90],"#ffe58f","#d47800"),(120,360,[180,240,300],"#ffbdb3","#42000b"),(360,1440,[480,720,1080],"#dcc6f7","#2c0a58")]
B,C=[],[]
for a,b,m,p,q in R:
    e=[a,*m,b];n=len(e)-1
    for i in range(n): f=i/(n-1);B.append(e[i+1]);C.append(to_hex((1-f)*np.array(to_rgb(p))+f*np.array(to_rgb(q))))
C.append('#8a6d5b');
def draw(names,shares,title,order,credit,out,rest=None):
    left=.02+max(map(len,names))*.0088+.012
    n=len(names);fig,ax=plt.subplots(figsize=(8,.36*n+.9),dpi=150);ax.set_position([left,0,.98-left,1])
    for r in range(n):
        x=0
        for j,w in enumerate(shares[r]): ax.barh(r,w,left=x,height=.82,color=C[j],lw=0);x+=w
        ax.text(-.012,r,names[r],ha='right',va='center',fontsize=10,color='#0b0b0b')
    ax.set_ylim(n-.45,-.55);ax.set_xlim(0,1);ax.set_yticks([]);ax.set_xticks([0,.25,.5,.75,1],['nobody','a quarter','half of the residents','three quarters','all']);ax.tick_params(length=0,colors='#52514e',labelsize=9)
    for s in ax.spines.values(): s.set_visible(False)
    for v in (.25,.5,.75): ax.axvline(v,c='#ffffff',lw=1)
    h=fig.get_figheight();T=lambda y,t,z,c,**k: fig.text(.02,1+y/h,t,fontsize=z,color=c,va='bottom',**k)
    T(.42,title,14,'#0b0b0b',weight='bold');T(.12,order,9.5,'#52514e')
    L=[(1,'up to ½ h'),(3,'½ to 1 h'),(5,'1 to 2 h'),(7,'2 to 4 h'),(9,'4 to 6 h'),(11,'6 to 24 h')]+([(len(C)-1,rest)] if rest else [])
    fig.legend(handles=[Patch(color=C[i],label=l) for i,l in L],ncol=len(L),loc='upper center',frameon=False,fontsize=8.5,bbox_to_anchor=(.5,-.3/h),columnspacing=1.2,handlelength=1.4)
    fig.text(.02,-.68/h,'\n'.join(chr(10).join(textwrap.fill(q,158) for q in c.split(chr(10))) for c in credit),fontsize=6.8,color='#52514e',va='top',linespacing=1.35);fig.savefig(out,bbox_inches='tight',pad_inches=.18,facecolor='#fcfcfb')
