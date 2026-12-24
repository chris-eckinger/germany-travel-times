# whose.py WORK : "Whose main station is yours?" Every tile of Germany goes to the main station its times keep step with best (150 places all over the country, over 60 km away)
import sys,re,warnings,numpy as np
from scipy.spatial import cKDTree
warnings.filterwarnings('ignore');S=sys.argv[1];sys.path[:0]=[S+'/season',S+'/upd'];import lib;lib.D=S+'/tick/lin/';from container import read_container
g=lambda n,t:lib.get('tiles.bin',n,t);la,lo=g('latitude_e7','<i4')/1e7,g('longitude_e7','<i4')/1e7;ao=g('access_offsets','<i4').astype('i8');ast=g('access_stations','<i4');asc=g('access_seconds','<u2');pop=np.fromfile(S+'/eof/pop.bin','<f4').astype(float)
m=np.load(S+'/upd/four/rep/m.npz',allow_pickle=True);nA=int(m['nA']);ll=m['ll'][:nA];nm=m['names'][:nA].astype(str);XY=lambda a,b:np.c_[a*110.57,b*71.5];xy=XY(ll[:,0],ll[:,1]);xt=XY(la,lo)
mode=read_container(S+'/upd/c/germany/live/weekday.bin')[1]['trip_mode'];con=np.fromfile(S+'/upd/four/rep/live_weekday.con','<i4').reshape(-1,6);# 0 bus, 1 tram, underground, S-Bahn, 2 train
rail=(mode[con[:,0]]==2)&((con[:,5]&1)>0);calls=np.bincount(con[rail,1],minlength=nA)[:nA]
G=[]
for i in np.argsort(-calls):
    if calls[i]<20: break
    if re.search('Hbf|Hauptbahnhof',nm[i]) and not re.match('Linz|Wels|Innsbruck|Wörgl',nm[i]) and 47.2<ll[i,0]<55.1 and 5.9<ll[i,1]<15.1 and all(np.hypot(*(xy[i]-xy[j]))>15 for j in G): G.append(i)
G=np.array(G);print('main stations',len(G),[(nm[i],int(calls[i])) for i in G])
o=np.fromfile('orig2','<i4');use=np.linspace(0,len(o)-1,190).astype(int);V=[]
for k in use:
    v=np.array(np.memmap(f'oc_{k%4}','<f4','r').reshape(-1,nA,2)[k//4][:,0]);
    if (v>=0).mean()>.5: V.append((k,np.where(v>=0,v,np.inf).astype('f4')))
V=V[:150];ho=xy[o[[k for k,_ in V]]];V=np.array([v for _,v in V]);TG=V[:,G];TG[~np.isfinite(TG)]=np.nan;print('places',len(V))
has=np.flatnonzero(np.diff(ao)>0);who=np.full(len(la),-1,'i2')
for a in range(0,len(has),40000):
    t=has[a:a+40000];ln=ao[t+1]-ao[t];A=np.r_[0,np.cumsum(ln)[:-1]];ix=np.repeat(ao[t],ln)+np.arange(ln.sum())-np.repeat(A,ln);Y=np.minimum.reduceat(V[:,ast[ix]]+(asc[ix]/60).astype('f4'),A,axis=1);Y[~np.isfinite(Y)]=np.nan;x=xt[t];Y[np.hypot(ho[:,0][:,None]-x[:,0],ho[:,1][:,None]-x[:,1])<60]=np.nan
    C=np.full((len(t),len(G)),99.,'f4')
    for j in range(len(G)):
        z=np.flatnonzero(np.hypot(*(x-xy[G[j]]).T)<140)
        if len(z): d=Y[:,z]-TG[:,j][:,None];d=abs(d-np.nanmedian(d,0));C[z,j]=np.nan_to_num(np.nanmean(np.minimum(d,60),0),nan=99)
    who[t]=np.where(C.min(1)<98,C.argmin(1),-1)
near=cKDTree(xy[G]).query(xt)[1];z=who>=0;print('tiles with a main station',z.sum(),'the nearest one: tiles',(who==near)[z].mean().round(3),'residents',np.average((who==near)[z],weights=pop[z]).round(3))
sh=np.bincount(who[z],pop[z],len(G));print('most residents',[(nm[G[i]],round(sh[i]/1e6,2)) for i in np.argsort(-sh)[:8]],'most land',[(nm[G[i]],int(c)) for i,c in sorted(enumerate(np.bincount(who[z],minlength=len(G))),key=lambda q:-q[1])[:8]])
np.savez('whose.npz',who=who,G=G,names=nm[G],la=la,lo=lo,ll=ll[G])
