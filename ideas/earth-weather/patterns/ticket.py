# ticket.py IN OUT: copies weekday.bin, nobody gets on or off where the D-Ticket does not count (as countries.js does for Germany)
import sys,struct,numpy as np
b=bytearray(open(sys.argv[1]+'/weekday.bin','rb').read());n=struct.unpack_from('<I',b,12)[0];s={}
for e in range(n):
    at=64+40*e;s[bytes(b[at:at+24]).rstrip(b'\0').decode()]=(b[at+24],)+struct.unpack_from('<II',b,at+28)
print({k:v[1] for k,v in s.items()})
g=lambda k:np.frombuffer(b,{1:'u1',2:'<u2',4:'<i4'}[s[k][0]],s[k][1],s[k][2])
c=g('hop_deutschlandticket') if 'hop_deutschlandticket' in s else np.repeat(g('trip_deutschlandticket'),g('trip_hops'))
f=g('hop_flags');assert len(c)==len(f);f[c==0]=0;print('hops with the ticket',(c>0).mean());open(sys.argv[2]+'/weekday.bin','wb').write(b)
