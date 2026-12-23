# where the long-distance trains run, from the page's own data (used by around.py)
import struct,numpy as np
from collections import Counter
def container(f):
    b=open(f,'rb').read(); n=struct.unpack_from('<I',b,12)[0]
    def get(name,t):
        for e in range(n):
            a=64+40*e
            if b[a:a+24].split(b'\0')[0].decode()==name:
                c,o=struct.unpack_from('<II',b,a+28); return np.frombuffer(b,t,c,o)
    return get
def station_places(folder):   # a station lies about where the shortest walk begins
    g=container(folder+'/tiles.bin'); la,lo,off,st,se=g('latitude_e7','<i4'),g('longitude_e7','<i4'),g('access_offsets','<i4'),g('access_stations','<i4'),g('access_seconds','<u2')
    tile=np.repeat(np.arange(len(la)),np.diff(off)); o=np.lexsort((se,st)); s,i=np.unique(st[o],return_index=True); n=int(st.max())+1
    A=np.full(n,np.nan); O=A.copy(); A[s]=la[tile[o[i]]]/1e7; O[s]=lo[tile[o[i]]]/1e7; return A,O
def lines(folder,mode=2,least=6):
    """long-distance trains: pairs of stations served one after the other, both ways together, at least `least` trains a day"""
    g=container(folder+'/weekday.bin'); first,hops,m,dt=g('trip_first_station','<i4'),g('trip_hops','<u2'),g('trip_mode','u1'),g('trip_deutschlandticket','u1'); arr=g('hop_arrival_station','<i4')
    at=np.r_[0,np.cumsum(hops,dtype=np.int64)]
    c=Counter()
    for t in np.flatnonzero((m==mode)&(dt==0)):
        p=int(first[t])
        for q in arr[at[t]:at[t+1]].tolist():
            if p!=q: c[(min(p,q),max(p,q))]+=1
            p=q
    return [(a,b,n) for (a,b),n in c.items() if n>=least]
