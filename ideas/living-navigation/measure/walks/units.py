import sys,glob,os,zlib,struct,numpy as np; from multiprocessing import Pool
D=os.environ['D']+'/reg/'
def blocks(f):
    b=open(f,'rb').read()
    for i in range(struct.unpack_from('<I',b,12)[0]):
        cnt,o,n=struct.unpack_from('<III',b,64+40*i+28); yield b[o:o+n]
def one(f):
    k=os.path.basename(f)[0]; r={}
    for z in blocks(f):
        if not z: continue
        b=np.frombuffer(zlib.decompress(z),'u1'); t,e,a=[int(sum(int(b[j+3*q])<<(8*q) for q in range(4))) for j in range(3)]
        head=12+3*t; cnt=b[head:head+t].astype(int); w=head+t+e+3*a; s=b[w:].reshape(3,e).astype(int); s=s[0]|s[1]<<8|s[2]<<16; v=(s>>1)^-(s&1)
        off=np.r_[0,np.cumsum(cnt)]; own=np.repeat(np.arange(t),cnt); c=np.cumsum(v); base=np.r_[0,c][off[:-1]]; sec=c-base[own]
        pre=b[:w].tobytes(); 
        for u in (1,5,10,15):
            q=(sec+u//2)//u; d=np.diff(q,prepend=0); d[off[:-1][cnt>0]]=q[off[:-1][cnt>0]]; y=np.where(d<0,-2*d-1,2*d); p=np.concatenate([y&255,y>>8&255,y>>16]).astype('u1').tobytes()
            if u==1: assert p==b[w:].tobytes()
            r[k,u]=r.get((k,u),0)+len(zlib.compress(pre+p,9))
        r[k,'now']=r.get((k,'now'),0)+len(z); r[k,'walks']=r.get((k,'walks'),0)+e; r[k,'longest']=max(r.get((k,'longest'),0),0)
    return r
if __name__=='__main__':
    F=[f for f in glob.glob(D+'[abc]-*.bin')]; T={}
    for r in Pool(4).imap_unordered(one,F,8):
        for k,v in r.items(): T[k]=T.get(k,0)+v
    for u in ('now',1,5,10,15,'walks'): print(u,{k:round(T[k,u]/1e6,1) for k in 'abc'},'all',round(sum(T[k,u] for k in 'abc')/1e6,1))
