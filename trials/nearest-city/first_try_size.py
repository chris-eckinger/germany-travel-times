import numpy as np,zlib,sys,lzma
S=sys.argv[1]+'/';D=S+'sc/europe/';v=np.fromfile(S+'rk/band.out.0','u2')/10;hi=np.fromfile(D+'tile_high.Uint32Array','u4').astype('u8');lo=np.fromfile(D+'tile_low.Uint32Array','u4').astype('u8')
o=np.argsort((hi&np.uint64(0xFFFFF))<<np.uint64(32)|lo);k=np.minimum(np.round(v/5),25)[o].astype('u1');k[v[o]>120]=25;pos=((hi[o]&np.uint64(0xFFFFF))<<np.uint64(32)|lo[o])
r7=pos>>np.uint64(24);a=np.r_[True,r7[1:]!=r7[:-1]];r8=pos>>np.uint64(21);b=np.r_[True,r8[1:]!=r8[:-1]]&~a;c=~a&~b;pa=np.maximum.accumulate(np.where(a,np.arange(len(k)),0))
z=lambda x:len(zlib.compress(x.tobytes(),9))/1e6
print('over 2 h',(k==25).mean().round(3),'goals 0:',(v==0).mean().round(4))
for n,m in(('a',a),('b',b),('c',c)):
    x=k[m];d=(x.astype(int)-k[pa][m]).astype('i1');e=np.diff(x.astype(int),prepend=0).astype('i1');print(n,m.sum(),'plain %.2f, against the tile before %.2f, against the large tile %.2f MB'%(z(x),z(e),z(d)))
print('all in one row %.2f MB, lzma %.2f'%(z(k),len(lzma.compress(k.tobytes()))/1e6))
