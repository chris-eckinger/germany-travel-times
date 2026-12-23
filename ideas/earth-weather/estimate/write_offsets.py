# the correction per tile, per region: streams a, b, c (the page's classes, in their order), one signed byte per tile in steps of 4 minutes
import numpy as np,zlib,struct,json,os,sys
out=sys.argv[1];t=np.fromfile('off_tile.bin','<i4');r=np.fromfile('off_reg.bin','<i4');p=np.fromfile('off_pos.bin','<i4');u=np.load('offs/order.npy');f=np.load('offs/final.npy');v=f[np.searchsorted(u,t)]
def container(path,streams):
    head=64+40*len(streams);body=b'';dirs=b''
    for k,raw in streams.items():
        c=zlib.compress(raw,9);body+=b'\0'*((8-(head+len(body))%8)%8);dirs+=k.encode().ljust(24,b'\0')+struct.pack('<BBHIII',1,0,0,len(raw),head+len(body),len(c));body+=c
    open(path,'wb').write(b'GTTDATA1'+struct.pack('<III',head,len(streams),1)+b'patterns'.ljust(44,b'\0')+dirs+body);return os.path.getsize(path)
tot=[];z=0;na=0
for q in np.unique(r):
    s=np.where(r==q)[0];q7=p[s]>>6;q8=p[s]>>3;a=np.r_[True,q7[1:]!=q7[:-1]];b=~a&np.r_[True,q8[1:]!=q8[:-1]];c=~a&~b
    z+=(v[s][a]==0).sum();na+=a.sum();tot.append(container(f'{out}/tiles-{q}.bin',{k:v[s][m].astype('i1').tobytes() for k,m in (('a',a),('b',b),('c',c))}))
print(len(tot),'files',sum(tot),'bytes, largest',max(tot),'; class a without correction %.3f'%(z/na))
j=json.load(open(out+'/about.json'));j['correctionStep']=4;json.dump(j,open(out+'/about.json','w'))
# the places need their region's corrections too: added to the place files, so that one file per place is enough
import subprocess
def read(path):
    b=open(path,'rb').read();n=struct.unpack_from('<I',b,12)[0];o={}
    for e in range(n):
        x=64+40*e;at,ln=struct.unpack_from('<II',b,x+32);o[b[x:x+24].rstrip(b'\0').decode()]=zlib.decompress(b[at:at+ln])
    return o
tot=0
for q in np.unique(r):
    c=read(f'{out}/tiles-{q}.bin')
    for d in ('from','to'):
        n=f'{out}/place-{d}-{q}.bin';o=read(n);o.update(c);tot+=container(n,o)
print('place files',tot)
