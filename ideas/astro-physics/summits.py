"""Summits of the travel-time map: local bests, how much they stand out, and whether they stay on another day.
Run in FOLDER with in/tiles.bin, the maps lab/s<day><direction> of three places and the stations file given as argument."""
import numpy as np, struct, subprocess, sys
from scipy.spatial import cKDTree
def table(path):
    b=open(path,'rb').read();out={}
    for e in range(struct.unpack_from('<I',b,12)[0]):
        a=64+40*e;out[b[a:a+24].rstrip(b'\0').decode()]=struct.unpack_from('<III',b,a+24)
    return b,out
b,h=table('in/tiles.bin');n=h['latitude_e7'][1];get=lambda k,t:np.frombuffer(b,t,h[k][1],h[k][2])
la,lo=get('latitude_e7','<i4')/1e7,get('longitude_e7','<i4')/1e7;ao,ast=get('access_offsets','<u4').astype(int),get('access_stations','<i4');acs=get('access_seconds','<u2')
c,q=table(sys.argv[1]);
import zlib
def part(k):
    for w in (15,31,-15):
        try: return zlib.decompressobj(w).decompress(c[q[k][2]:])
        except zlib.error: pass
    raise SystemExit('cannot read '+k)
names=part('names_utf8');no=np.frombuffer(part('name_offsets'),'<u4').astype(int)
if len(no)<=q['name_offsets'][1]//2 or no[-1]!=len(names): print('offsets',no[:6],len(no),len(names))
def name(t):
    s,e=ao[t],ao[t+1]
    if s==e:return '-'
    k=ast[s+int(np.argmin(acs[s:e]))];return names[no[k]:no[k+1]].decode()
xy=np.c_[(la)*111.2,lo*111.3*np.cos(np.radians(51))];p=cKDTree(xy).query_pairs(1.12,output_type='ndarray')
p=np.r_[p,p[:,::-1]];p=p[np.argsort(p[:,0],kind='stable')];st=np.searchsorted(p[:,0],np.arange(n+1)).astype('<i4');p[:,1].astype('<i4').tofile('lab/w_l');st.tofile('lab/w_s');print('links',len(p))
D=np.zeros(24);D[6:22]=1/16;R={}
for k in '03':
    for d in '01':
        m=np.memmap(f'lab/s{k}{d}','<u2','r').reshape(3,n,24);R[k+d]=np.stack([(x@D).astype('f4') for x in m])
def summits(v):
    v=v.astype('<f4');v.tofile('lab/w_v');np.argsort(v,kind='stable').astype('<i4').tofile('lab/w_o')
    subprocess.run(['bin/summits',str(n),str(len(p)),'lab/w_v','lab/w_o','lab/w_s','lab/w_l','lab/w_out'],check=True)
    return np.fromfile('lab/w_out','<f4').reshape(-1,4)
A={}
for nm,f in (('Berlin',lambda x:x[0]),('three cities',lambda x:x.mean(0))):
    for k in ('00','01','30'):
        v=f(R[k]);s=summits(v);s=s[np.argsort(-s[:,1])];A[nm,k]=(v,s)
        print('\n',nm,k,'summits:',len(s),'| standing out by 10/20/30/45/60 min:',[int((s[:,1]>=x).sum()) for x in (10,20,30,45,60)],'| 30 min and 20+ tiles:',int(((s[:,1]>=30)&(s[:,2]>=20)).sum()))
        for t,pr,z,_ in s[:16]: print(f'   {v[int(t)]:4.0f} min, stands out {min(pr,999):4.0f}, {int(z):7d} tiles  {name(int(t))}')
    for o in ('01','30'):
        a,b2=A[nm,'00'][1],A[nm,o][1]
        for lim in (20,30,45):
            x=a[a[:,1]>=lim,0].astype(int);y=b2[b2[:,1]>=lim*.6,0].astype(int);d,_=cKDTree(xy[y]).query(xy[x]);print(nm,'00 ->',o,f'stand out {lim}+:',len(x),'still within 3 km:',round(100*np.mean(d<3)),'%')
import pickle;pickle.dump({k:(v[0],v[1]) for k,v in A.items()},open('lab/summits.pkl','wb'))
