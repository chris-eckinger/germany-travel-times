# a prepared small picture of the surroundings: how right is it from a starting point some km away, and how many bytes
import numpy as np, json, zlib, warnings; warnings.simplefilter('ignore')
T=np.array(json.load(open('tiles.json')));P=json.load(open('cplaces.json'));n=len(P);w=T[:,2]
t=np.stack([np.fromfile(f'c{i}.bin',np.uint16) for i in range(n)]).astype(float)
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]);step=lambda v:np.searchsorted(B,np.round(v))
x=T[:,1]*111.32*np.cos(np.radians(51));y=T[:,0]*110.57
z=np.load('left.npz');X=z['L'];p=np.zeros(48);s=np.zeros(X.shape[1])
for _ in range(8): p=np.nanmean(X-s,axis=1);s=np.nan_to_num(np.nanmean(X-p[:,None],axis=0));s-=s.mean()
d48,t48=z['d'],z['t'];e=np.geomspace(1,900,45);mid=np.sqrt(e[1:]*e[:-1]);cv=np.array([np.nanmedian((t48*np.exp(-s))[(d48>=a)&(d48<b)]) for a,b in zip(e[:-1],e[1:])]);g=np.isfinite(cv)
names=[q[0] for q in P];acc={k:[] for k in ('distance and tile','commonest colour','start 0.8 km away','start 2.5 km away','start 5 km away','mix of the two farther')};bands={k:[] for k in acc};size=[];sizem=[];off={}
for c in range(16):
    i=[names.index(f'c{c}'+q) for q in ('','-near','-2.5','-5')];cx,cy=P[i[0]][2]*111.32*np.cos(np.radians(51)),P[i[0]][1]*110.57
    d=np.hypot(x-cx,y-cy);k=(d<50);tr=t[i[0]][k];ss=step(tr)
    est={'distance and tile':np.interp(np.log(np.maximum(d[k],1)),np.log(mid[g]),cv[g])*np.exp(s[k]),'commonest colour':np.full(k.sum(),B[max(np.bincount(ss).argmax()-1,0)]+1.),'start 0.8 km away':t[i[1]][k],'start 2.5 km away':t[i[2]][k],'start 5 km away':t[i[3]][k],'mix of the two farther':(t[i[2]][k]+t[i[3]][k])/2}
    for a,v in est.items():
        r=step(v)==ss;o=np.abs(step(v)-ss)<=1;acc[a].append((r.mean(),o.mean(),(r*w[k]).sum()/w[k].sum(),np.median(np.abs(v-tr))))
        bands[a].append([(r[(tr>=lo)&(tr<hi)].sum(),((tr>=lo)&(tr<hi)).sum()) for lo,hi in ((0,60),(60,120),(120,240),(240,2000))])
    size.append(len(zlib.compress(ss.astype(np.uint8).tobytes(),9)));q=np.round(tr/5).astype(np.uint8);sizem.append(len(zlib.compress(np.diff(q,prepend=0).astype(np.uint8).tobytes(),9)))
print('coarse tiles within 50 km',k.sum(),'| bytes per packet: colours',int(np.mean(size)),max(size),' minutes in fives',int(np.mean(sizem)))
print('estimate | right colour, worst start | at most one off | right by residents | middle error min || right by true time <1h 1-2h 2-4h >4h')
for a,v in acc.items():
    v=np.array(v);b=np.array(bands[a]).sum(0);print(f'{a:24s} {v[:,0].mean():.2f} {v[:,0].min():.2f} | {v[:,1].mean():.2f} | {v[:,2].mean():.2f} | {np.median(v[:,3]):.0f} ||',(b[:,0]/b[:,1]).round(2))
print('--- one stored number per starting tile (its typical extra minutes against the prepared start)')
C={k:[] for k in ('0.8 km','2.5 km','5 km')};BB={k:[] for k in C};S1=[];S2=[]
for c in range(16):
    i=[names.index(f'c{c}'+q) for q in ('','-near','-2.5','-5')];cx,cy=P[i[0]][2]*111.32*np.cos(np.radians(51)),P[i[0]][1]*110.57;d=np.hypot(x-cx,y-cy);k=d<50;tr=t[i[0]][k];ss=step(tr)
    for a,j in zip(C,i[1:]):
        v=t[j][k];sh=np.round(np.median(tr-v));v=np.maximum(v+sh,1);v5=np.maximum(np.round(t[j][k]/5)*5+sh,1);r=step(v)==ss;C[a].append((r.mean(),(np.abs(step(v)-ss)<=1).mean(),(r*w[k]).sum()/w[k].sum(),np.median(np.abs(v-tr)),(step(v5)==ss).mean(),abs(sh)));BB[a].append([(r[(tr>=lo)&(tr<hi)].sum(),((tr>=lo)&(tr<hi)).sum()) for lo,hi in ((0,60),(60,120),(120,240),(240,2000))])
    f=lambda u:np.round(u/5).astype(int)
    a5,b5=f(tr),f(t[i[2]][k]);raw=len(zlib.compress(np.diff(a5,prepend=0).astype(np.int8).tobytes(),9));con=len(zlib.compress((a5-b5).astype(np.int8).tobytes(),9));con2=len(zlib.compress(np.diff(a5-b5,prepend=0).astype(np.int8).tobytes(),9));S1.append(raw);S2.append(min(raw,con,con2))
for a in C: v=np.array(C[a]);b=np.array(BB[a]).sum(0);print(f'{a:7s} right {v[:,0].mean():.2f} worst {v[:,0].min():.2f} | one off {v[:,1].mean():.3f} | residents {v[:,2].mean():.2f} | middle error {np.median(v[:,3]):.0f} | with minutes in fives {v[:,4].mean():.2f} | shift up to {v[:,5].max():.0f} ||',(b[:,0]/b[:,1]).round(2))
print('packet in minutes alone',int(np.mean(S1)),'as difference to one 2.5 km away',int(np.mean(S2)))
o=np.sort(w)[::-1];cs=np.cumsum(o)/o.sum();print('share of residents (sampled tiles) in the best N coarse cells of the box',{n:round(float(cs[n-1]),2) for n in (2000,5000,10000,20000,40000)})
