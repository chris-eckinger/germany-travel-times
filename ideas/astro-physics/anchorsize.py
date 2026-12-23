# anchorsize.py FOLDER : bytes of one ready-made map: one value per H3 7 or 6 cell (its first tile), 1 byte on the colour steps, compressed. Needs out/full1 (4 anchors, every tile)
import numpy as np,struct,sys,h3,zlib,lzma
S=sys.argv[1]+'/';sys.argv=['x',sys.argv[1]]
b=open(S+'in/tiles.bin','rb').read();n=struct.unpack_from('<I',b,12)[0];o={}
for e in range(n):
    a=64+40*e;nm=b[a:a+24].rstrip(b'\0').decode();c,f=struct.unpack_from('<II',b,a+28)
    if 'e7' in nm:o[nm]=np.frombuffer(b,'<i4',c,f)/1e7
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.])
def aligned(levels):
    e=np.r_[0,B];w=np.diff(np.sqrt(e));n=np.maximum(1,np.floor(w/w.sum()*(levels-1))).astype(int)
    while n.sum()<levels-1:n[np.argmax(w/n)]+=1
    return np.concatenate([np.linspace(a,b,k+1)[:-1] for a,b,k in zip(e[:-1],e[1:],n)]+[[1440.]])
m=np.fromfile(S+'out/full1','<u2').reshape(-1,len(o['latitude_e7']),24)[:,:,6:22].mean(2)
fine=np.array([h3.str_to_int(h3.latlng_to_cell(a,b,9)) for a,b in zip(o['latitude_e7'],o['longitude_e7'])],'u8')
order=np.argsort(fine);fine=fine[order];E=aligned(256)
for res in (7,6):
    p=fine>>np.uint64(3*(15-res));first=np.r_[True,p[1:]!=p[:-1]];cell=np.cumsum(first)-1
    for levels in (256,64):
        E=aligned(levels);out=[]
        for v in m:
            x=v[order][first];q=np.clip(np.searchsorted(E,x,'left')-1,0,len(E)-2).astype('u1');dl=np.diff(q,prepend=q[:1]).astype('u1')
            out.append((min(len(zlib.compress(z.tobytes(),9)) for z in (q,dl)),min(len(lzma.compress(z.tobytes())) for z in (q,dl)),100*np.mean(np.searchsorted(B,x[cell],'left')!=np.searchsorted(B,v[order],'left'))))
        z=np.array(out).mean(0);print(f'H3 {res}: {first.sum()} cells, {levels} levels: deflate {z[0]/1000:.0f} kB, xz {z[1]/1000:.0f} kB; tile differs in colour from the first tile of its cell: {z[2]:.0f}%')
