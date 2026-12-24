"""table_stations.py SHARED-TABLE-FILE DATA OUT: which station of the joined timetables every station of the shared table is (last section of the file)."""
import zlib,sys,numpy as np
d=zlib.decompress(open(sys.argv[1],'rb').read());h=np.frombuffer(d[:4*50],'<i4');at=h[21+20];g=[];last=0
while len(g)<h[1]:
    v=shift=0
    while True:
        b=d[at];at+=1;v|=(b&127)<<shift;shift+=7
        if b<128:break
    last+=v;g.append(last)
assert at==len(d)
part=np.fromfile(sys.argv[2]+'/part_b.i4','i4');np.save(sys.argv[3],np.argsort(part,kind='stable')[g])     # the file numbers the stations region by region
