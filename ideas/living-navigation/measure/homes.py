"""Whose service gets clearly worse with a new German edition? Best-served stop within 15 minutes on foot, by residents.
   python3 homes.py FOLDER TILES.npz LIVE_BRANCH   FOLDER: made by editions.py extract. TILES.npz: arrays of the new fine (s_) and coarse (c_) tile files with their walks (made by walks/pack.py)"""
import sys; F,TILES,LIVE=sys.argv[1:4]
import sys,json,subprocess,numpy as np; from scipy.spatial import cKDTree; from collections import Counter
from editions import *
z=np.load(TILES); pop=z['s_population'].reshape(-1,7).sum(1); la=z['s_latitude_e7'][::7]/1e7; lo=z['s_longitude_e7'][::7]/1e7
xy=lambda a,o:np.c_[a*111.2,(o-10)*111.2*np.cos(np.radians(51.2+0*a))*np.cos(np.radians(a))/np.cos(np.radians(51.2+0*a))]
H=xy(la,lo); print('residents',pop.sum())
def serve(F,k):
    D=load(F,'germany',k); i=once(D); q=D['q'][i]; N=D['stations']; calls=np.bincount(q,minlength=N); hh=np.unique(q*100+np.minimum(D['t'][i]//3600,29)); hrs=np.bincount(hh//100,minlength=N); return D,calls,hrs
L=LIVE; g=lambda p:subprocess.run(['git','show',L+':docs/'+p],capture_output=True).stdout; m=json.loads(g('manifest.json'))
hid=lambda s:(s['h3_high'].astype(np.uint64)<<np.uint64(32))|s['h3_low']
I=[];O=[];Q=[];W=[]
for p in m['finer_tiles']['groups']['split']['parts']:
    open(F+'/x.bin','wb').write(g(p['file']['file'])); s=read_container(F+'/x.bin')[1]; I.append(hid(s)); O.append(np.diff(s['access_offsets'].astype(np.int64))); Q.append(s['access_stations']); W.append(s['access_seconds'])
I,O,Q,W=[np.concatenate(x) for x in (I,O,Q,W)]; ids=(z['s_h3_high'].astype(np.uint64)<<np.uint64(32))|z['s_h3_low']; pos=np.searchsorted(ids,I); print('live fine tiles',len(I),'new',len(ids),'same',(ids[pos.clip(0,len(ids)-1)]==I).sum()); same=ids[pos.clip(0,len(ids)-1)]==I
A=(np.repeat(pos//7,O),Q,W,np.repeat(same,O)); n=z['s_n']; B=(np.repeat(np.arange(len(ids))//7,n),z['s_access_stations'],z['s_access_seconds'],np.ones(n.sum(),bool))
def walkbest(T,v,limit=900):
    t,q,w,ok=T; k=ok&(w<=limit); r=np.zeros(len(H)); np.maximum.at(r,t[k],v[q[k]]); return r
for k in ('weekday','friday','saturday','sunday'):
    a,ca,ha=serve(F+'/old',k); b,cb,hb=serve(F+'/new',k); o,n_,oh,nh=walkbest(A,ca),walkbest(B,cb),walkbest(A,ha),walkbest(B,hb)
    reach=np.zeros(len(cb),bool); reach[z['s_access_stations']]=1; reach[z['c_access_stations']]=1; bad0=(cb>=8)&~reach; print('=====',k,'| served stops without any walk (8 or more calls):',bad0.sum(),'| residents with 90%% or more of the calls: %.1f%%'%(100*pop[n_>=.9*o].sum()/pop.sum()))
    halved=(oh>=6)&(nh<=.5*oh); fewer=(o>=20)&(n_<=.4*o)&~halved; gone=(oh>=6)&(nh==0); print('   residents: hours halved',pop[halved].sum(),', of them nothing left',pop[gone].sum(),'; calls down to 40%',pop[fewer].sum())
    for title,bad in (('halved',halved),('fewer',fewer)):
        left=np.flatnonzero(bad); r=0
        while len(left) and r<7:
            t=cKDTree(H[left]); Lq=t.query_ball_point(H[left],4); w=np.array([pop[left[l]].sum() for l in Lq]); c=w.argmax(); mm=left[Lq[c]]
            if w[c]<2500: break
            d=np.hypot(*(xy(a['la'],a['lo'])-H[left[c]]).T); near=np.flatnonzero(d<3); near=near[np.argsort(-(ca[near]))][:3]; e=lambda v:int(np.median(v[mm]))
            print(f'   {title} {w[c]:6d} residents {la[left[c]]:.2f} {lo[left[c]]:.2f} median calls {e(o)}->{e(n_)} hours {e(oh)}->{e(nh)} |',', '.join(a['name'](int(x)) for x in near)); left=np.setdiff1d(left,mm); r+=1
