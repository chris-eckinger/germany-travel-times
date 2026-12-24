# Idea 5zzg on delivered countries: python3 known_walks_new.py FOLDER PREP COUNTRY...     FOLDER/old/COUNTRY and FOLDER/new/COUNTRY hold split-000.bin, footpaths.bin, stations.bin
# (new ones also stations.walk.bin) of country-data; PREP: the folder with container.py. Unpacks them there for known_walks.py (footpaths.bin is replaced).
import sys,json,os,struct; sys.path.insert(0,os.path.abspath(sys.argv[2])); os.chdir(sys.argv[1])
from container import read_container
import numpy as np,h3
def write(p,st):
    n=list(st);off=64+40*len(n);head=bytearray(max(off,4096));head[:8]=b'GTTDATA1';struct.pack_into('<II',head,8,off,len(n));off=4096;body=b''
    for i,k in enumerate(n):
        v=st[k];b=v.tobytes();pad=(-len(body))%8;body+=b'\0'*pad;at=64+40*i;head[at:at+len(k)]=k.encode();head[at+24]=v.itemsize;head[at+25]=v.dtype.kind=='i'; struct.pack_into('<III',head,at+28,len(v),off+len(body),len(b));body+=b
    open(p,'wb').write(bytes(head)+body)
for v in ('old','new'):
    for L in sys.argv[3:]:
        d=f'{v}/{L}';T=read_container(d+'/split-000.bin')[1];F=read_container(d+'/footpaths.bin')[1];w=d+'/stations.walk.bin';W=read_container(w if os.path.exists(w) else d+'/stations.bin')[1]
        ids=(T['h3_high'].astype('u8')<<np.uint64(32))|T['h3_low'];c=np.array([h3.cell_to_latlng(h3.int_to_str(int(i))) for i in ids]);la,lo=T['latitude_e7']/1e7,T['longitude_e7']/1e7
        print(v,L,len(la),'tiles; start away from the middle, m: middle/most',np.percentile(1000*np.hypot((la-c[:,0])*111.2,(lo-c[:,1])*111.2*np.cos(np.radians(la))),[50,99]).round())
        write(d+'/tiles.bin',{k:T[k] for k in ('latitude_e7','longitude_e7','access_offsets','access_stations','access_seconds')})
        write(d+'/footpaths.x',{k:F[k] for k in F});os.replace(d+'/footpaths.x',d+'/footpaths.bin');write(d+'/where.bin',{k:W[k] for k in ('latitude_e7','longitude_e7')});json.dump({L:[0,len(la)]},open(d+'/ranges.json','w'))
