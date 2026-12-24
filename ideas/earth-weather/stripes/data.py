# data.py : read by stripes.py. Mean minutes (6 to 20 h, weekday) from places to every tile of Germany
import sys,re,numpy as np
S=sys.argv[1];sys.path[:0]=[S+'/season',S+'/upd'];import lib;lib.D=S+'/tick/lin/'
g=lambda n,t:lib.get('tiles.bin',n,t);la,lo=g('latitude_e7','<i4')/1e7,g('longitude_e7','<i4')/1e7;ao=g('access_offsets','<i4').astype('i8');ast=g('access_stations','<i4');asc=(g('access_seconds','<u2')/60).astype('f4');pop=np.fromfile(S+'/eof/pop.bin','<f4').astype(float)
m=np.load(S+'/upd/four/rep/m.npz',allow_pickle=True);nA=int(m['nA']);ll=m['ll'][:nA];nm=m['names'][:nA].astype(str);o=np.fromfile(S+'/obs/orig2','<i4');has=np.flatnonzero(np.diff(ao)>0);st=ao[has]
city=np.r_[np.fromfile(S+'/obs/orig_l','<i4')]# main stations
short=[re.sub(r'S\+U |,.*| ?\(Main\)| Haupt.*| Hbf.*| Bahnhof| Land.*','',nm[i]).strip() for i in city]
def tiles(k):
    v=np.array(np.memmap(S+f'/obs/ol_{k%4}','<f4','r').reshape(-1,nA,2)[k//4][:,0]);v=np.where(v>=0,v,np.inf).astype('f4');y=np.minimum.reduceat(v[ast[:ao[has[-1]+1]]]+asc[:ao[has[-1]+1]],st);return np.where(np.isfinite(y),y,np.nan)
