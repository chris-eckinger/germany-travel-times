import sys,numpy as np
import os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','prep'))
import os,json
from container import read_container
D=os.environ['DOCS']+'/'
site=json.load(open(D+'manifest.json'));C=json.load(open(D+'countries.json'))['countries']
def load(c,kind='weekday'):
    e=site if c=='germany' else C[c]
    s=read_container(D+e['stations']['file']['file'])[1];t=read_container(D+e['days'][kind]['file']['file'])[1]
    la,lo=s['latitude_e7']/1e7,s['longitude_e7']/1e7;h=t['trip_hops'].astype(np.int64);n=len(h);H=h.sum();fh=np.r_[0,np.cumsum(h)[:-1]]
    to=t['hop_arrival_station'].astype(np.int64);fr=np.empty(H,np.int64);fr[1:]=to[:-1];fr[fh]=t['trip_first_station']
    km=np.hypot((la[fr]-la[to])*111.2,(lo[fr]-lo[to])*111.32*np.cos(np.radians(la[to])))
    return dict(s=s,t=t,la=la,lo=lo,trip=np.repeat(np.arange(n),h),fh=fh,h=h,fr=fr,to=to,km=km,ride=t['hop_ride'].astype(np.int64),dwell=t['hop_dwell'].astype(np.int64))
def name(s,i):o=s['name_offsets'];return s['names_utf8'].tobytes()[o[i]:o[i+1]].decode()
if __name__=='__main__':
    for c in sys.argv[1:] or ['germany']+sorted(C):
        try:x=load(c)
        except Exception as e:print(c,'skip',repr(e)[:80]);continue
        r,k=x['ride'],x['km'];z=(r==0)
        # runs of zero hops
        st=z&~np.r_[False,z[:-1]&(x['trip'][1:]==x['trip'][:-1])];rid=np.cumsum(st)*z;R=np.bincount(rid,k*z)[1:];L=np.bincount(rid)[1:]
        if c=='germany':print('ride: gcd',np.gcd.reduce(r),'median',np.median(r),'dwell',np.unique(x['dwell'][:100000])[:6],list(x['t']))
        v=k/np.maximum(r,1)*3600
        print(f"{c:22s} hops {len(r):9d} zero {z.mean()*100:5.1f}%  runs>=3km {(R>=3).sum():6d} >=5km {(R>=5).sum():6d} >=10km {(R>=10).sum():5d} longest {R.max() if len(R) else 0:6.1f}km/{L.max() if len(L) else 0} hops; nonzero >150km/h & >3km {((v>150)&~z&(k>3)).sum()} not on minute {(r%60!=0).mean()*100:.0f}%",flush=True)
