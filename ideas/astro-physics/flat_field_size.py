import numpy as np,zlib,lzma
D=np.zeros(24);D[6:22]=1/16;n=1619098
def day(f):
    m=np.memmap(f,'<u2','r').reshape(-1,n,24);return np.stack([(x@D).astype('f4') for x in m])
A=day('lab/full00')
for nm,f in (('Sunday to','lab/full30'),('direction to->from','lab/full01')):
    P=np.median(day(f)-A,0)
    for q in (5,10,20):
        r=np.clip(np.round(P/q),-127,127).astype('i1');d=np.diff(r,prepend=r[:1]).astype('i1');print(nm,'steps of',q,'min: plain',round(len(zlib.compress(r.tobytes(),9))/1e6,2),'MB, best',round(min(len(lzma.compress(x.tobytes())) for x in (r,d))/1e6,2),'MB; mean change %.1f'%np.abs(P).mean())
    for b in (7,49):
        c=np.array([np.median(P[i:i+b]) for i in range(0,n,b)]);print('  blocks of',b,'error, middle %.1f, 90%% %.1f min; size %.2f MB'%(*np.percentile(np.abs(P-np.repeat(c,b)[:n]),(50,90)),len(lzma.compress(np.round(c/5).clip(-127,127).astype('i1').tobytes()))/1e6))
