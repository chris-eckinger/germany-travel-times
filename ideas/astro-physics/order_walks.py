"""Idea 49: python3 -I order_walks.py <folder of the tile files>: reads walks out of the tile files, writes them with the stops of a tile in another order, compares the packed size. Needs the package deflate."""
import sys,glob,random,struct,zlib,deflate,numpy as np
from multiprocessing import Pool
z=lambda b: len(deflate.zlib_compress(bytes(b),12))
def planes(v): v=np.asarray(v,'u4'); return (v&255).astype('u1').tobytes()+((v>>8)&255).astype('u1').tobytes()+((v>>16)&255).astype('u1').tobytes()
zz=lambda s:(s<<1)^(s>>31)
def decode(b):
    h=np.frombuffer(b[:12],'u1').reshape(4,3); n,e,a=[int(h[0,k])|int(h[1,k])<<8|int(h[2,k])<<16|int(h[3,k])<<24 for k in range(3)]
    at=12; pop=b[at:at+3*n]; at+=3*n; cnt=b[at:at+n]; at+=n; code=b[at:at+e]; at+=e
    f=np.frombuffer(b[at:at+3*a],'u1').reshape(3,a).astype('i8'); at+=3*a; w=np.frombuffer(b[at:at+3*e],'u1').reshape(3,e).astype('i8'); at+=3*e; assert at==len(b)
    f=f[0]|f[1]<<8|f[2]<<16; w=w[0]|w[1]<<8|w[2]<<16; f=((f>>1)^-(f&1)).tolist(); w=((w>>1)^-(w&1)).tolist()
    T=[]; rec=[]; last=0; x=0; i=0
    for c in cnt:
        s=0; L=[]
        for _ in range(c):
            p=code[i]
            if p==255: last+=f[x]; x+=1; st=last; rec=rec[:249] if len(rec)>=250 else rec
            else: st=rec.pop(p)
            rec.insert(0,st); s+=w[i]; L.append((st,s)); i+=1
        T.append(L)
    return h.tobytes(),pop,cnt,T
def encode(pop,cnt,T,how):
    rec=[]; last=0; C=bytearray(); F=[]; W=[]
    for L in T:
        if how=='recent': L=sorted(L,key=lambda q:(rec.index(q[0]) if q[0] in rec else 999,q[0]))
        elif how=='recentrev': L=sorted(L,key=lambda q:(-(rec.index(q[0]) if q[0] in rec else -1),q[0]))
        elif how=='station': L=sorted(L)
        elif how=='seconds': L=sorted(L,key=lambda q:q[1])
        s=0
        for st,t in L:
            if st in rec: p=rec.index(st); C.append(p); rec.pop(p)
            else:
                C.append(255); F.append(zz(st-last)); last=st
                if len(rec)>=250: rec=rec[:249]
            rec.insert(0,st); W.append(zz(t-s)); s=t
    return bytes(C),planes(F),planes(W)
def one(b):
    h,pop,cnt,T=decode(b); r={}; e=sum(map(len,T))
    for how in ('now','seconds','recent','recentrev','station'):
        C,F,W=encode(pop,cnt,T,how); full=h+pop+cnt+C+F+W; assert how!='now' or full==b,(len(full),len(b)); r[how]=z(full)
        if how in('now','recentrev','recent'): r[how+':code']=z(C); r[how+':new']=z(F); r[how+':seconds']=z(W)
    r['residents']=z(pop); r['counts']=z(cnt); r['tiles']=len(cnt); r['entries']=e; return r
def streams(fs,n):
    out=[]
    for f in fs:
        d=open(f,'rb').read()
        for e in range(struct.unpack_from('<I',d,12)[0]):
            k,c,o,s=struct.unpack_from('<4I',d,64+40*e+24); b=zlib.decompress(d[o:o+s])
            if len(b)>3000: out.append(b)
    random.seed(2); return random.sample(out,min(n,len(out)))
if __name__=='__main__':
    for k,n in (('a',60),('b',16),('c',12)):
        S=streams(random.Random(5).sample(sorted(glob.glob(sys.argv[1]+'/%s-*.bin'%k)),12),n); R=Pool(4).map(one,S,chunksize=1); t={q:sum(x[q] for x in R) for q in R[0]}
        print(k,len(S),'streams |',' '.join('%s %d'%(q,v) for q,v in t.items())); print('   against now:',' '.join('%s %.1f%%'%(q,100*t[q]/t['now']) for q in ('seconds','recent','recentrev','station')))
