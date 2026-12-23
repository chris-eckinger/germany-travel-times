# blind.py: around 60 places drawn by residents, where is a bicycle quicker than the page's usual average by public transport?
from lib import *
w=np.fromfile('residents.bin','<f4').astype(float);la=get('tiles.bin','latitude_e7',np.int32)/1e7;lo=get('tiles.bin','longitude_e7',np.int32)/1e7;R=[int(x) for x in open('rand.txt').read().split()]
D=[];M=[];W=[];K=[]
for j,p in enumerate(R):
    m=np.fromfile(f'b/{j}','<f4');d=np.hypot((la-la[p])*110.57,(lo-lo[p])*111.32*np.cos(np.radians(la[p])));k=(d<40)&(w>0)&(np.arange(len(w))!=p);D.append(d[k]);M.append(np.where(np.isfinite(m[k])&(m[k]>0),m[k],1e4));W.append(w[k]);K.append(np.full(k.sum(),j))
D,M,W,K=map(np.concatenate,(D,M,W,K));dens=np.array([W[(K==j)&(D<5)].sum() for j in range(60)]);np.savez('blind.npz',D=D,M=M,W=W,K=K,dens=dens)
B=[0,1,2,3,4,6,8,10,15,20,30,40];print('km',B)
for name,v,f in (('slow 12 km/h',12,1.35),('usual 15 km/h',15,1.3),('electric 20 km/h',20,1.3)):
    b=D*f/v*60+3;row=[]
    for x,y in zip(B,B[1:]):
        s=[np.average((b<M)[(K==j)&(D>=x)&(D<y)],weights=W[(K==j)&(D>=x)&(D<y)]) for j in range(60) if ((K==j)&(D>=x)&(D<y)).any()];row.append(round(100*np.mean(s)))
    print(name,'% of residents at that distance reached quicker by bike',row)
b=D*1.3/15*60+3
# half-distance per place and by density
half=[]
for j in range(60):
    r=[np.average((b<M)[k],weights=W[k]) if (k:=(K==j)&(D>=x)&(D<x+2)).any() else 1 for x in range(0,38)];q=[i for i,z in enumerate(r) if z<.5];half.append(q[0]+1 if q else 39)
half=np.array(half);o=np.argsort(dens);print('distance where half are quicker by bike: 10/50/90%',np.quantile(half,[.1,.5,.9]));
for n,g in zip(('thin','middle','dense'),np.array_split(o,3)): print(n,'residents within 5 km',np.quantile(dens[g],[0,1]).round(),'half distance',np.median(half[g]))
# on the map: colour steps up to 1 h
for lo_,hi in ((0,15),(15,30),(30,40),(40,50),(50,60),(60,90),(90,120)):
    k=(M>=lo_)&(M<hi);print(f'{lo_}-{hi} min by public transport: bike quicker for {100*np.average((b<M)[k],weights=W[k]):.0f}% of residents, saves (middle) {np.median((M-b)[k&(b<M)]) if (k&(b<M)).any() else 0:.0f} min')
