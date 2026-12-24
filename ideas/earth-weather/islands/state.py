# which German state every node lies in, from Natural Earth (public domain); writes state.npz
import sys,struct,zipfile,numpy as np
from matplotlib.path import Path
S=sys.argv[1]  # SCRATCH: ne/a.zip there is ne_10m_admin_1_states_provinces.zip
z=zipfile.ZipFile(S+'/ne/a.zip');b=z.read('ne_10m_admin_1_states_provinces.shp');d=z.read('ne_10m_admin_1_states_provinces.dbf')
nr,hl,rl=struct.unpack('<IHH',d[4:12]);fl=[];p=32;o=1
while d[p]!=13: fl.append((d[p:p+11].split(b'\0')[0].decode(),o,d[p+16]));o+=d[p+16];p+=32
g=lambda i,n:[d[hl+i*rl+a:hl+i*rl+a+l].decode('utf8','ignore').strip(' \0') for m,a,l in fl if m==n][0]
p=100;i=0;sh={}
while p<len(b):
    n=struct.unpack('>i',b[p+4:p+8])[0]*2;r=b[p+8:p+8+n]
    if g(i,'admin')=='Germany' and r[:4]==b'\5\0\0\0':
        np_,nt=struct.unpack('<ii',r[36:44]);pa=list(np.frombuffer(r,'<i4',np_,44))+[nt];xy=np.frombuffer(r,'<f8',2*nt,44+4*np_).reshape(-1,2);sh[g(i,'name')]=[xy[a:c] for a,c in zip(pa,pa[1:])]
    p+=8+n;i+=1
print(list(sh))
for w in sys.argv[2:]:
    ll=np.load(w+'/nodes.npz')['ll'][:,::-1];st=np.full(len(ll),'',dtype='U30')
    for k,rs in sh.items():
        c=np.zeros(len(ll),int)
        for r in rs:c+=Path(r).contains_points(ll)
        st[c%2==1]=k
    q=np.flatnonzero(st=='');h=np.flatnonzero(st!='')
    from scipy.spatial import cKDTree
    st[q]=st[h[cKDTree(ll[h]).query(ll[q])[1]]];np.savez(w+'/state.npz',st=st);print(w,len(q))
