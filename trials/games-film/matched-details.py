# Kept detail from several earlier pictures: in every area more weight for the one whose coarse picture changes in step with the new one. One new place, 8 at random.
#     python3 matched-details.py FOLDER DIRECTION
# FOLDER holds in/tiles.bin (export_inputs.mjs), full0.bin and full1.bin (many.c, 0 to and 1 from the places), groups.bin, groups6.bin, groups5.bin (groups.cjs, resolution 7, 6, 5); fewer-tiles.py writes sub.bin, sub6.bin, sub5.bin
import numpy as np,struct,sys
S=sys.argv[1]+'/';b=open(S+'in/tiles.bin','rb').read()
def get(w):
    for i in range(struct.unpack_from('<I',b,12)[0]):
        a=64+40*i
        if b[a:a+24].rstrip(b'\0').decode()==w: c,o=struct.unpack_from('<II',b,a+28);return np.frombuffer(b,np.int32,c,o)
la,lo=get('latitude_e7')/1e7*111.2,get('longitude_e7')/1e7*70
BORD=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080]);col=lambda v:np.digitize(v,BORD);n=1619098
def nearest(x,y,k):
    # the k nearest coarse tiles, itself among them
    N=len(x);out=np.empty((N,k),np.int32)
    for f in range(0,N,2000):
        D=(x[f:f+2000,None]-x[None])**2+(y[f:f+2000,None]-y[None])**2;out[f:f+2000]=np.argpartition(D,k,1)[:,:k]
    return out
rng=np.random.default_rng(3);d=int(sys.argv[2]);F=np.memmap(S+f'full{d}.bin',np.float32).reshape(-1,n)
for r in('6','5'):
    g=np.fromfile(S+f'groups{r}.bin',np.int32);s=np.fromfile(S+f'sub{r}.bin',np.int32);at=np.empty(g.max()+1,np.int32);at[g[s]]=np.arange(len(s));to=at[g];nb=nearest(la[s],lo[s],7)
    C=np.array([F[p][s] for p in range(49)])
    def wobble(p,q): x=C[p]-C[q];return np.std(x[nb],1)
    for K in(3,8,16):
        a=[];bb=[];c=[];e9=[];e0=[]
        for p in rng.permutation(49)[:8]:
            o=[q for q in rng.permutation(49) if q!=p][:K];v=np.asarray(F[p]);ok=v<600;ok[s]=False
            W=np.array([wobble(p,q) for q in o]);best=np.argmin(W,0)[to];w=1/(W+.5)**2;w/=w.sum(0)
            mean=np.zeros(n,np.float32);pick=np.zeros(n,np.float32);mix=np.zeros(n,np.float32)
            for i,q in enumerate(o):
                D=F[q]-C[q][to];mean+=D/K;m=best==i;pick[m]=D[m];mix+=D*w[i][to]
            base=C[p][to];rt=lambda e:100*(col(base+e)==col(v))[ok].mean()
            a.append(rt(mean));bb.append(rt(pick));c.append(rt(mix));e0.append(np.percentile(abs(base+mean-v)[ok],90));e9.append(np.percentile(abs(base+mix-v)[ok],90))
        print('dir',d,'res',r,'one new place,',K,'references: mean %.1f | best-matching per area %.1f | weighted by match %.1f ; 9 of 10 below %.1f -> %.1f'%tuple(map(np.mean,(a,bb,c,e0,e9))),flush=True)
