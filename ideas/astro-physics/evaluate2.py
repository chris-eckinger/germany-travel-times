# evaluate2.py FOLDER near : the far part of a neighbour's map, shifted by a few numbers
import numpy as np,sys,struct
S=sys.argv[1]+'/';what=sys.argv[2]
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);step=lambda v:np.searchsorted(B,v,'left')
DAY=np.zeros(24);DAY[6:22]=1/16
def tiles():
    b=open(S+'in/tiles.bin','rb').read();n=struct.unpack_from('<I',b,12)[0];o={}
    for e in range(n):
        a=64+40*e;nm=b[a:a+24].rstrip(b'\0').decode();c,f=struct.unpack_from('<II',b,a+28)
        if 'e7' in nm:o[nm]=np.frombuffer(b,'<i4',c,f)/1e7
    return o['latitude_e7'],o['longitude_e7']
la,lo=tiles();T=np.arange(0,len(la),81);G=[list(map(int,l.split())) for l in open(S+'near.txt')]
if what=='near':
    for d in '10':
        m=np.concatenate([np.fromfile(f'{S}out/near{d}{x}','<u2').reshape(-1,19989,24) for x in ('aa','ab')])@DAY;m=m.reshape(16,5,-1)
        for j,km in enumerate((1,3,10,30),1):
            out=[]
            for g in range(16):
                p=G[g][j];a,b=m[g,0],m[g,j];dx=(lo[T]-lo[p])*111.3*np.cos(np.radians(la[p]));dy=(la[T]-la[p])*110.6;r=np.hypot(dx,dy);far=r>4*km+20;sec=((np.arctan2(dy,dx)+np.pi)/(np.pi/4)).astype(int)%8+8*(r>150)
                raw=np.mean(step(a)[far]!=step(b)[far]);est=a.copy()
                rng=np.random.default_rng(g)
                one=a+np.median((b-a)[rng.choice(np.where(far)[0],64)])                       # one number for the whole country, from 64 tiles
                for s in range(16):
                    w=np.where(far&(sec==s))[0]
                    if len(w): est[w]+=np.median((b-a)[rng.choice(w,min(16,len(w)))])         # one number per direction and distance, from 16 tiles each
                out.append([raw,np.mean(step(one)[far]!=step(b)[far]),np.mean(step(est)[far]!=step(b)[far]),np.abs(est-b)[far].mean(),far.mean()])
            o=np.array(out);print(f'dir {d} neighbour at {km} km: other colour, unchanged {100*o[:,0].mean():.1f}%, one number {100*o[:,1].mean():.1f}%, per direction {100*o[:,2].mean():.1f}% (worst place {100*o[:,2].max():.1f}%), mean error {o[:,3].mean():.1f} min, tiles that count {100*o[:,4].mean():.0f}%')
