# order.py IN OUT METHOD : the same inputs with the stations in another order (busy = most rides first, curve = along a space-filling curve, random)
import numpy as np,struct,sys,os,shutil
I,O,how=sys.argv[1:4];os.makedirs(O,exist_ok=True)
def read(f):
    b=bytearray(open(f'{I}/{f}','rb').read());n=struct.unpack_from('<I',b,12)[0];d={}
    for e in range(n):
        at=64+40*e;nm=bytes(b[at:at+24]).rstrip(b'\0').decode();c,o=struct.unpack_from('<II',b,at+28)
        if c==0: d[nm]=np.empty(0,'<i4');continue
        t={(1,0):'<u1',(2,0):'<u2',(4,0):'<u4',(4,1):'<i4'}[(b[at+24],b[at+25])];d[nm]=np.frombuffer(b,t,c,o)
    return b,d
fb,F=read('footpaths.bin');off=F['footpath_offsets'];S=len(off)-1;wb,W=read('weekday.bin');tb,T=read('tiles.bin')
if how=='busy': key=-np.bincount(W['hop_arrival_station'],minlength=S)
elif how=='random': key=np.random.default_rng(0).permutation(S)
else:
    ac,at=T['access_stations'],np.repeat(np.arange(len(T['latitude_e7'])),np.diff(T['access_offsets']));o=np.argsort(T['access_seconds'],kind='stable')[::-1]
    near=np.full(S,1<<30);near[ac[o]]=at[o];key=near  # the number of its nearest tile: tiles stand in the order of the hexagon tree
order=np.argsort(key,kind='stable');new=np.empty(S,'<i4');new[order]=np.arange(S)
for nm in ('trip_first_station','hop_arrival_station','mismatch_station'): W[nm][:]=new[W[nm]]
T['access_stations'][:]=new[T['access_stations']]
sb,C=read('stations.bin');C['change_row'][:]=C['change_row'][order].copy()
cnt=np.diff(off)[order];src=np.concatenate([np.arange(off[s],off[s+1]) for s in order]) if len(order) else 0
t=new[F['footpath_targets'][src]];s=F['footpath_seconds'][src].copy();F['footpath_targets'][:]=t;F['footpath_seconds'][:]=s;off[:]=np.r_[0,np.cumsum(cnt)]
for f,b in (('footpaths.bin',fb),('weekday.bin',wb),('tiles.bin',tb),('stations.bin',sb)): open(f'{O}/{f}','wb').write(b)
