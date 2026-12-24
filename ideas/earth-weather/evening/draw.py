# draw.py : the map of night.py's result as a view from above at night
import sys;sys.path.insert(0,'../season');import lib,numpy as np
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt;from matplotlib.colors import to_rgb;import matplotlib.patheffects as pe
la=lib.get('tiles.bin','latitude_e7','<i4')/1e7;lo=lib.get('tiles.bin','longitude_e7','<i4')/1e7;n=np.load('n.npy');p=np.fromfile('../eof/pop.bin','<f4');n=np.where(np.load('nd.npy')>180,18,n)   # over 3 h by day: no evening either
g=np.select([n<=20,n==21,n==22,n==23],[0,1,2,3],4);bg='#0b0d17';C=['#262a44','#5d3a6e','#b04a63','#ee8a43','#ffe9a8']
s=[100*p[g==i].sum()/p.sum() for i in range(5)];print([round(x,1) for x in s])
x=lo*69.7;y=la*111.2;st=.45;x0,y0=x.min()-6,y.min()-6;nx,ny=int((x.max()+6-x0)/st),int((y.max()+6-y0)/st);I=np.ones((ny,nx,3))*to_rgb(bg);c=np.array([to_rgb(k) for k in C]);ix=((x-x0)/st).astype(int);iy=((y-y0)/st).astype(int)
from scipy.spatial import cKDTree
gx,gy=np.meshgrid(np.arange(nx),np.arange(ny));d,j=cKDTree(np.c_[x,y]).query(np.c_[gx.ravel()*st+x0,gy.ravel()*st+y0],distance_upper_bound=.75,workers=4);ok=d<9;I.reshape(-1,3)[ok]=c[g[j[ok]]]
plt.rcParams['font.family']=['Inter','DejaVu Sans'];f=plt.figure(figsize=(8.4,9.7),dpi=170,facecolor=bg);a=f.add_axes([.005,.075,.735,.82]);a.imshow(I,origin='lower',extent=(x0,x0+nx*st,y0,y0+ny*st),interpolation='antialiased');a.axis('off')
for m,b,l in(('Hamburg',53.55,10.0),('Berlin',52.52,13.4),('Hanover',52.37,9.73),('Cologne',50.94,6.96),('Frankfurt',50.11,8.68),('Leipzig',51.34,12.37),('Dresden',51.05,13.74),('Nuremberg',49.45,11.08),('Stuttgart',48.78,9.18),('Munich',48.14,11.57),('Bremen',53.08,8.8),('Rostock',54.09,12.13)):
    a.text(l*69.7,b*111.2,m,fontsize=7.6,ha='center',va='center',color='white',path_effects=[pe.withStroke(linewidth=2.2,foreground='#0b0d17')])
f.text(.03,.955,'When does the evening end?',fontsize=21,weight='bold',color='white')
f.text(.03,.905,'You leave the nearest city in the evening. Up to which hour is the way home by bus and train\nabout as quick as by day (at most 30 minutes longer)?',fontsize=10.2,color='#c9cbd6',linespacing=1.45)
N=['until midnight','until 23:00','until 22:00','until 21:00','until 20:00 at most']
f.text(.735,.70,'Still quick',fontsize=11,weight='bold',color='white');f.text(.735,.682,'share of residents',fontsize=8.4,color='#a9acbb')
for i in range(5):
    k=4-i;yy=.645-i*.042;f.patches.append(plt.Rectangle((.735,yy-.006),.026,.021,transform=f.transFigure,fc=C[k],ec='#6b6f86',lw=.5));f.text(.772,yy,f'{N[i]}',fontsize=9.4,color='white');f.text(.772,yy-.0155,f'{s[k]:.0f}%',fontsize=8.6,color='#a9acbb')
f.text(.03,.016,'Monday to Thursday, January 2027, with that month\'s building works. City: the quickest of the 105 with at least 80,000 residents, from its main station (centre where it has none). Mean of each hour, waiting\nincluded; by day: 8 to 18 h. Darkest also where the way takes over 3 h by day. On-call buses without a fixed timetable are missing. Cities abroad are left out.\nTimetable: DELFI e.V., provided by gtfs.de, changed, CC BY 4.0 (creativecommons.org/licenses/by/4.0). Walking paths: © OpenStreetMap contributors, ODbL (openstreetmap.org/copyright). \nResidents: Statistische Ämter des Bundes und der Länder, Zensus 2022, changed, dl-de/by-2-0 (govdata.de/dl-de/by-2-0). Own calculation.',fontsize=5.6,color='#8c90a3',linespacing=1.5)
f.savefig('evening.png',facecolor=bg)
