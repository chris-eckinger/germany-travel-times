# country_marks.py INPUT OUT FIRST_TILE END_TILE : one byte per trip of the weekday, 0 = all its stations lie in the country with these tiles, 1 = any other trip
import numpy as np,sys,struct
I=sys.argv[1];a,b=map(int,sys.argv[3:5])
def rd(f,*w):
    m=np.memmap(f'{I}/{f}.bin','u1','r');n=struct.unpack_from('<I',m[:64].tobytes(),12)[0];o={}
    for e in range(n):
        h=m[64+40*e:104+40*e].tobytes();k=h[:24].split(b'\0')[0].decode()
        if k in w:c,f0=struct.unpack_from('<II',h,28);t='<u2' if k in('access_seconds','trip_hops') else '<i4';o[k]=np.frombuffer(m,t,c,f0)
    return [o[k] for k in w]
off,st,se=rd('tiles','access_offsets','access_stations','access_seconds');tile=np.repeat(np.arange(len(off)-1),np.diff(off))
o=np.lexsort((se,st));s=st[o];first=np.r_[True,s[1:]!=s[:-1]];home=np.full(max(s.max(),0)+600000,-1);home[s[first]]=tile[o[first]];ins=(home>=a)&(home<b)
fs,nh,ar=rd('weekday','trip_first_station','trip_hops','hop_arrival_station');start=np.r_[0,np.cumsum(nh[:-1].astype('i8'))]
allin=np.minimum.reduceat(ins[ar].astype('u1'),start)&ins[fs];(1-allin).astype('u1').tofile(sys.argv[2]);print('inland trips',int(allin.sum()),'of',len(fs),'stations',int(ins.sum()))
