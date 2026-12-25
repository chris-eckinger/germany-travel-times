"""Idea 49: python3 -I columns.py <how many files, by lot> <container files ...>: every column as it is, and with differences, signs folded (z), bytes (s) or bits (b) sorted. Needs the package deflate."""
import zlib,struct,sys,glob,random,os,numpy as np
import deflate
from multiprocessing import Pool
W={0:1,1:1,2:2,3:2,4:4,5:4}
def z(b): return len(deflate.zlib_compress(b,12))
def filt(s,w,m):
    n=len(s)//w*w
    if w==1:
        if m=='d': return np.diff(np.frombuffer(s,'u1'),prepend=np.uint8(0)).tobytes()
        return s
    u=np.frombuffer(s[:n],'<u%d'%w)
    if 'd' in m: u=np.diff(u,prepend=u[:1]*0).astype('<u%d'%w)
    if 'z' in m: i=u.astype('<i%d'%w); u=((i<<1)^(i>>(8*w-1))).astype('<u%d'%w)
    a=u.view('u1').reshape(-1,w)
    if 's' in m: a=a.T
    if 'b' in m: a=np.packbits(np.unpackbits(a,axis=1,bitorder='little').T.copy(),axis=1)
    return a.tobytes()+s[n:]
def one(f):
    d=open(f,'rb').read(); R=[]
    for e in range(struct.unpack_from('<I',d,12)[0]):
        n=d[64+40*e:88+40*e].rstrip(b'\0').decode(); k,c,o,s=struct.unpack_from('<4I',d,64+40*e+24)
        try: r=zlib.decompress(d[o:o+s])
        except zlib.error: R.append((n,k,c,s,s,s,{})); continue
        w=max(1,len(r)//max(c,1)); w=w if w in(1,2,4) else 1; o0=z(r); t={'raw':o0}
        for m in (('d',) if w==1 else ('s','b','ds','dzs','dz','db','dzb')): t[m]=z(filt(r,w,m))
        R.append((n,k,c,len(r),s,o0,t))
    return R
if __name__=='__main__':
    fs=sorted(sys.argv[2:]); random.seed(3); fs=random.sample(fs,min(len(fs),int(sys.argv[1]))); T={}; tot=[0,0,0]
    for R in Pool(4).imap(one,fs):
        for n,k,c,raw,s,o0,t in R:
            x=T.setdefault((n,k),[0,0,0,0,{}]); x[0]+=c; x[1]+=raw; x[2]+=s; x[3]+=o0
            for m,v in t.items(): x[4][m]=x[4].get(m,0)+v
    for (n,k),(c,raw,s,o0,t) in sorted(T.items(),key=lambda q:-q[1][2]):
        b=min(t,key=t.get) if t else '-'; tot[0]+=s; tot[1]+=o0; tot[2]+=t.get(b,s); print('%-24s %4d n %9d raw %9d now %8d libdeflate %8d best %-4s %8d'%(n,k,c,raw,s,o0,b,t.get(b,s)))
    print('sum',tot,np.round(100*np.array(tot)/tot[0],1))
