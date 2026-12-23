# how many prepared starts and files for all countries; positions: digits of H3 sizes 4 to 9, three bits each
import struct,zlib,json,glob,numpy as np
base=glob.glob('../pk/docs/trial/regions-0b*/')[0];ix=json.load(open(base+'index.json'));b=open(base+'shapes.bin','rb').read();comp=struct.unpack_from('<I',b,16)[0]==1;S={}
for e in range(struct.unpack_from('<I',b,12)[0]):
    at=64+40*e;S[b[at:at+24].split(b'\0')[0].decode()]=struct.unpack_from('<III',b,at+28)
a4=a6=l6=l5m=0;tiles=0;small=0;rows=[]
for r,q in enumerate(ix['regions']):
    if not q['tiles']: continue
    c,o,n=S[str(r)];x=b[o:o+n];x=np.frombuffer(zlib.decompress(x) if comp else x,np.uint8);m=len(x)//4;assert m==q['tiles'],(m,q['tiles'])
    pos=np.cumsum(x[m:2*m].astype(np.int64)|(x[2*m:3*m].astype(np.int64)<<8)|(x[3*m:].astype(np.int64)<<16));sm=(x[:m]&1)>0
    u6,i6=np.unique(pos>>9,return_inverse=True);s6=np.bincount(i6,sm,len(u6))
    # a small area with fewer than 10 fine tiles (about 200 people) shares the start of its larger area (size 5)
    lone=s6<10;starts=(~lone).sum()+len(np.unique(u6[lone]>>3))
    rows.append((r,len(np.unique(pos>>15)),len(u6),(~lone).sum(),starts,m,sm.sum(),sm[~lone[i6]].sum()))
R=np.array(rows);t=R.sum(0);print('regions',len(R),'files (areas of size 4)',t[1],'small areas (size 6)',t[2],'of them with 10+ fine tiles',t[3],'| prepared starts if thin ones share',t[4],'| tiles',t[5],'fine',t[6],'share of fine tiles in the full ones',round(t[7]/t[6],3))
for n,s in (('all own',t[2]),('thin ones share',t[4])): print(n,s,'MB packets',round(s*570/1e6,1),'+ numbers',round(t[5]*.58/1e6,1),'MB; a file on average',round((s*570+t[5]*.58)/t[1]/1e3,1),'KB')
