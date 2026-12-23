"""One entry per train station of all published countries: name, place, trains a day, residents nearest to it."""
import sys,os,glob,re,unicodedata,json,numpy as np
W=os.environ['WORK']+'/';sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','prep'))
from container import read_container
from scipy.spatial import cKDTree
L={'ß':'ss','ø':'o','æ':'ae','œ':'oe','ł':'l','đ':'d','ð':'d','þ':'th','ı':'i'}
def simple(t):
    t=unicodedata.normalize('NFD',t.lower());t=''.join(c for c in t if not 0x300<=ord(c)<=0x36f);t=re.sub('[ßøæœłđðþı]',lambda m:L[m[0]],t);return re.sub('[^a-z0-9]+',' ',t).strip()
E=[]
for c in ['germany','austria','luxembourg','netherlands','belgium','denmark','sweden','norway','finland','czechia','france','great-britain','spain','ireland','estonia','latvia','lithuania','slovakia','slovenia','south-tyrol-trentino']:
    g=glob.glob(W+'docs/data/'+('stations.*' if c=='germany' else f'countries/{c}-stations.*'))
    if not g: continue
    s=read_container(g[0])[1];t=read_container(glob.glob(W+'docs/data/'+('service-day-weekday.*' if c=='germany' else f'countries/{c}-weekday.*'))[0])[1]
    H=t['trip_hops'].astype(np.int64);T=np.repeat(np.arange(len(H)),H);b=t['hop_arrival_station'].astype(np.int64);n=np.bincount(b[t['trip_mode'][T]>=1],minlength=len(s['latitude_e7']))
    home=s['at_home'].astype(bool) if 'at_home' in s else np.ones(len(n),bool);ok=np.flatnonzero((s['train_station']>0)&home&(n>0));o=s['name_offsets'];u=s['names_utf8'].tobytes()
    pat={'germany':'tiles-0*'}.get(c,c+'-coarse*');P=[read_container(f)[1] for f in sorted(glob.glob(W+'ac/coarse/'+pat))]
    la=np.concatenate([p['latitude_e7'] for p in P])/1e7;lo=np.concatenate([p['longitude_e7'] for p in P])/1e7;pop=(read_container(W+'ac/pop.bin')[1]['population'] if c=='germany' else np.concatenate([p['population'] for p in P])).astype(float)
    xy=lambda a,o_:np.c_[a*111.2,o_*111.32*np.cos(np.radians(a.mean() if len(a) else 50))]
    k=np.cos(np.radians(la.mean()));sx=np.c_[s['latitude_e7'][ok]/1e7*111.2,s['longitude_e7'][ok]/1e7*111.32*k];tx=np.c_[la*111.2,lo*111.32*k]
    d,i=cKDTree(sx).query(tx);w=np.bincount(i[d<10],pop[d<10],len(ok))
    for j,q in enumerate(ok): E.append((u[o[q]:o[q+1]].decode(),simple(u[o[q]:o[q+1]].decode()),c,s['latitude_e7'][q]/1e7,s['longitude_e7'][q]/1e7,int(n[q]),float(w[j])))
    print(c,len(ok),int(pop.sum()),int(w.sum()),flush=True)
# the same name within 1.5 km counts once
E.sort(key=lambda e:-e[5]);out=[];seen={}
for e in E:
    if any(abs(e[3]-f[3])<.015 and abs(e[4]-f[4])<.022 for f in seen.get(e[1],[])):
        continue
    seen.setdefault(e[1],[]).append(e);out.append(e)
json.dump([dict(n=e[0],c=e[2],la=e[3],lo=e[4],t=e[5],w=e[6]) for e in out],open(W+'ac/s.json','w'));print(len(E),len(out));print([ (e[0],e[5],int(e[6])) for e in out[:12]])
