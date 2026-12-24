# whose_picture.py : after whose.py. Draws the picture for the launch collection
import re,sys,numpy as np
from scipy.spatial import cKDTree
from scipy import ndimage as ni
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt;from matplotlib.colors import to_rgb;import matplotlib.patheffects as pe
z=np.load('whose.npz');who,la,lo,ll=z['who'],z['la'],z['lo'],z['ll'];names=z['names'];k=len(names);X=np.c_[lo*71.5*1.0,la*110.57];step=.8
x0,y0=X.min(0)-12;nx,ny=((X.max(0)+12-[x0,y0])/step).astype(int);gx,gy=np.meshgrid(x0+step*np.arange(nx),y0+step*np.arange(ny));d,i=cKDTree(X).query(np.c_[gx.ravel(),gy.ravel()]);W=np.where(d<1.6,who[i],-2).reshape(ny,nx)
land=ni.binary_fill_holes(ni.binary_closing(W>-2,iterations=2));has=W>=0;q=ni.distance_transform_edt(~has,return_distances=False,return_indices=True);F=np.where(land,W[tuple(q)],-2)    # empty land takes the colour beside it
small=np.zeros_like(land)     # patches under 40 square km take the colour around them; only for the picture, not for the figures
for a in range(k): L,c=ni.label(F==a);small|=(np.bincount(L.ravel(),minlength=c+1)*step*step<40)[L]&(L>0)
isl,c=ni.label(land);keepisl=(np.bincount(isl.ravel())*step*step<400)[isl]&land;small&=~keepisl;q=ni.distance_transform_edt(small|~land,return_distances=False,return_indices=True);F=np.where(small,F[tuple(q)],F);print('share of the land smoothed',small.sum()/land.sum())
# neighbours: six hues
nb={a:{} for a in range(k)}
for A,Bb in((F[:,1:],F[:,:-1]),(F[1:],F[:-1])):
    s=(A!=Bb)&(A>=0)&(Bb>=0)
    for a,b in zip(A[s],Bb[s]): nb[a][b]=nb[a].get(b,0)+1;nb[b][a]=nb[b].get(a,0)+1
P=['#8fbfe8','#f6b58c','#8fd6bf','#f3d27a','#f2b3cd','#b9aee9'];col={}
for a in sorted(range(k),key=lambda a:-sum(nb[a].values())): u=[sum(v for b,v in nb[a].items() if col.get(b)==c) for c in range(6)];col[a]=int(np.argmin(u))
I=np.ones((ny,nx,3))
for a in range(k): I[F==a]=to_rgb(P[col[a]])
e=np.zeros((ny,nx),bool);s=(F[:,1:]!=F[:,:-1])&(F[:,1:]>=0)&(F[:,:-1]>=0);e[:,1:]|=s;s=(F[1:]!=F[:-1])&(F[1:]>=0)&(F[:-1]>=0);e[1:]|=s;I[e]=1
fig=plt.figure(figsize=(9,12.2),dpi=200,facecolor='white');ax=fig.add_axes([.02,.075,.96,.82]);ax.imshow(I,origin='lower',extent=(x0,x0+nx*step,y0,y0+ny*step),interpolation='nearest');ax.axis('off')
def clean(n,p):
    if abs(p[0]-48.784)<.03 and abs(p[1]-9.18)<.05: return 'Stuttgart'
    if abs(p[0]-48.14)<.03 and abs(p[1]-11.56)<.05: return 'Munich'
    n=n.split(', ')[-1] if n.startswith('Hauptbahnhof,') else n;n=re.sub(r'\(.*?\)|S\+U |^S |Hauptbahnhof.*|Hbf.*|Bhf.*','',n).strip(' ,-/');n=n.split(',')[0].strip();return {'Nürnberg':'Nuremberg','Köln':'Cologne','Hannover':'Hanover','München':'Munich','MG':'Mönchengladbach','KA':'Karlsruhe'}.get(n,n)
size=np.bincount(F[F>=0],minlength=k);p=np.c_[ll[:,1]*71.5,ll[:,0]*110.57];ax.plot(p[:,0],p[:,1],'o',ms=3.2,mfc='#191919',mec='white',mew=.6);fig.canvas.draw();put=[]
big={'Berlin','Hamburg','Munich','Cologne','Frankfurt','Stuttgart','Hanover','Nuremberg','Leipzig','Dresden','Bremen','Dortmund'}
for a in sorted(range(k),key=lambda a:(clean(str(names[a]),ll[a]) not in big,-size[a])):
    n=clean(str(names[a]),ll[a]);fs=10 if n in big else 7.6
    if not n or (n not in big and size[a]<900): continue
    for dy,va in((5,'bottom'),(-5,'top')):
        t=ax.text(p[a,0],p[a,1]+dy,n,fontsize=fs,ha='center',va=va,color='#191919',weight='bold' if n in big else 'normal',path_effects=[pe.withStroke(linewidth=2.2,foreground='white')]);b=t.get_window_extent().expanded(1.03,1.0)
        if any(b.overlaps(c) for c in put): t.remove()
        else: put.append(b);break
own=float(sys.argv[1]);fig.text(.05,.962,'Which main station does your home hang on?',fontsize=21,weight='bold',color='#191919');fig.text(.05,.918,f'Each colour field hangs on one “Hbf”: trips from far away take about as long as to that station, plus a\nfixed number of minutes. For {round(own*100)} of 100 people it is not the nearest main station.',fontsize=11.5,color='#444444',linespacing=1.35)
fig.text(.05,.012,'Colours only separate neighbours; small patches are smoothed. Calculated from the timetable of a Monday to Thursday, leaving 6 to 20 h, trips of\nmore than 60 km. '+f'{k} stations named “Hbf” or “Hauptbahnhof” with long-distance or regional trains; towns whose station has another name have no\nfield of their own.\nTimetable: DELFI e.V., provided by gtfs.de, CC BY 4.0, changed. Residents: Zensus 2022, Statistische Ämter des Bundes und der Länder, dl-de/by-2-0.\nWalks and outline: © OpenStreetMap contributors, ODbL.',fontsize=7.4,color='#666666',linespacing=1.4)
fig.savefig('which-main-station.png');print('fields',k,'smallest',sorted(size)[:5],sorted({clean(str(names[a]),ll[a]) for a in range(k)}))
