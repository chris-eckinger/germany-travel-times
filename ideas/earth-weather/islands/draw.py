# draw.py WORK : three maps from join.py's result. A piece has the colour of its first city in the list; pieces under 100,000 residents are grey
import sys,numpy as np
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt;from matplotlib.colors import to_rgb;import matplotlib.patheffects as pe
W=sys.argv[1];z=np.load(W+'/nodes.npz',allow_pickle=True);P,ll,ce,la,lo=(z[k] for k in('P','ll','tile','la','lo'));L=np.load(W+'/lab.npz')
C=[('Cologne',50.941,6.958,'#2a78d6'),('Berlin',52.525,13.369,'#eb6834'),('Munich',48.14,11.56,'#4a3aa7'),('Hamburg',53.553,10.006,'#1baf7a'),('Frankfurt',50.107,8.663,'#e87ba4'),('Stuttgart',48.784,9.182,'#eda100'),('Leipzig',51.345,12.382,'#008300'),('Hanover',52.377,9.742,'#9c2f6b'),('Nuremberg',49.446,11.082,'#8a6d4b'),('Dresden',51.04,13.732,'#7fb8d8'),('Bremen',53.083,8.814,'#a8a23a')]
XY=lambda a,b:np.c_[np.asarray(b)*69.7,np.asarray(a)*111.2];X=XY(la,lo);x0,y0=X.min(0)-8;st=.75;nx,ny=((X.max(0)+8-[x0,y0])/st).astype(int);ix=((X-[x0,y0])/st).astype(int)
near=[int(np.argmin(np.hypot(*(XY(ll[:,0],ll[:,1])-XY([a],[b])).T))) for _,a,b,_ in C]
plt.rcParams['font.family']=['Inter','DejaVu Sans'];f=plt.figure(figsize=(12,6.9),dpi=170,facecolor='#fcfcfb')
def panel(j,q,head,sub):
    r=L[str(q)];s=np.bincount(r,P,len(P));col=np.tile(to_rgb('#dcdbd7'),(len(P)+1,1))
    for g in np.flatnonzero(s>=1e5): col[:-1][r==g]=to_rgb('#a3a19a')
    own={}
    for (n,_,_,c),k in zip(C,near):
        if s[r[k]]>=1e5 and r[k] not in own: own[r[k]]=n;col[:-1][r==r[k]]=to_rgb(c)
    I=np.ones((ny,nx,3))*to_rgb('#fcfcfb');o=np.argsort(s[r[ce]]*(ce>=0));I[ix[o,1],ix[o,0]]=col[ce[o]]
    a=f.add_axes([.012+j*.329,.1,.318,.675]);a.imshow(I,origin='lower',extent=(x0,x0+nx*st,y0,y0+ny*st),interpolation='antialiased');a.axis('off')
    for (n,b,l,_) in C:
        p=XY([b],[l])[0];a.plot(*p,'o',ms=2.6,mfc='#111111',mec='white',mew=.5);a.text(p[0]+7,p[1]+3,n,fontsize=7.6,color='#111111',path_effects=[pe.withStroke(linewidth=2,foreground='white')])
    f.text(.018+j*.329,.822,head,fontsize=13.5,weight='bold',color='#111111');f.text(.018+j*.329,.79,sub,fontsize=9,color='#52514e');print(q,own,np.sort(s)[::-1][:4]/1e6)
f.text(.018,.945,'When does Germany hang together?',fontsize=19,weight='bold',color='#111111')
f.text(.018,.905,'Places are joined when the trip between them by public transport takes no longer than the minutes above each map. Each colour is one connected piece.',fontsize=9.6,color='#52514e')
if __name__=='__main__':
    f.text(.018,.879,'January 2027, with building works: parts of the lines Berlin–Hanover and Halle–Sangerhausen have no trains. With normal local trains there, the two pieces stay apart at 46 minutes too.',fontsize=9.6,color='#52514e')
    for j,a in enumerate(((30,'30 minutes','Islands around the cities'),(40,'40 minutes','The west and south grow together'),(46,'46 minutes','Two pieces are left: west and east. A few minutes more and they join.'))): panel(j,*a)
    f.text(.018,.018,'Grey: pieces with fewer than 100,000 residents (dark grey: more, without one of the named cities). Centre to centre of areas about 6 km wide, mean of both directions and of departures from 6 to 20 h, Monday to\nThursday, waiting included. Timetable: DELFI e.V., provided by gtfs.de, changed, CC BY 4.0 (creativecommons.org/licenses/by/4.0). Walking paths: © OpenStreetMap contributors, ODbL (openstreetmap.org/copyright).\nResidents: Statistische Ämter des Bundes und der Länder, Zensus 2022, changed, dl-de/by-2-0 (govdata.de/dl-de/by-2-0). Own calculation.',fontsize=6.6,color='#6b6a66',linespacing=1.5)
    f.savefig('islands.png')
