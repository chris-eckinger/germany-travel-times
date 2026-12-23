# how many prepared starts and files for all countries; positions: digits of H3 sizes 4 to 9, three bits each
import struct,zlib,json,glob,numpy as np
base=glob.glob('../pk/docs/trial/regions-0b*/')[0];ix=json.load(open(base+'index.json'));b=open(base+'shapes.bin','rb').read();comp=struct.unpack_from('<I',b,16)[0]==1;S={}
for e in range(struct.unpack_from('<I',b,12)[0]):
    at=64+40*e;S[b[at:at+24].split(b'\0')[0].decode()]=struct.unpack_from('<III',b,at+28)

C={}
for r,q in enumerate(ix['regions']):
    if not q['tiles']: continue
    c,o,n=S[str(r)];x=b[o:o+n];x=np.frombuffer(zlib.decompress(x) if comp else x,np.uint8);m=len(x)//4
    pos=np.cumsum(x[m:2*m].astype(np.int64)|(x[2*m:3*m].astype(np.int64)<<8)|(x[3*m:].astype(np.int64)<<16));C[r]=int(len(np.unique(pos>>6)))
json.dump(C,open('coarse-counts.js'+'on.txt','w'));print(len(C),sum(C.values()))
