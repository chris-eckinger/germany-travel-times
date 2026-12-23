# The same for a list of 49 places of which 3, 5 or 8 are worked out in full.
#     python3 matched-details-lists.py FOLDER DIRECTION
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
    ex=np.mean(F,0);ok=ex<600;ok[s]=False;c9=col(ex)
    for K in(3,5,8):
      for t in range(2):
        o=list(rng.permutation(49)[:K]);det=[F[q]-C[q][to] for q in o];rest=[p for p in range(49) if p not in o];M=np.mean([C[p] for p in rest],0)[to]
        cnt=np.zeros((K,len(s)),np.float32)
        for p in rest:
            W=np.array([wobble(p,q) for q in o]);w=1/(W+.5)**2;cnt+=w/w.sum(0)
        full=np.sum([F[q] for q in o],0)
        a=(full+len(rest)*(M+np.mean(det,0)))/49;e=(full+len(rest)*M+sum(det[i]*cnt[i][to] for i in range(K)))/49
        f=lambda x:(100*(col(x)==c9)[ok].mean(),np.median(abs(x-ex)[ok]),np.percentile(abs(x-ex)[ok],90),np.percentile(abs(x-ex)[ok],99))
        print('dir',d,'res',r,'list of 49,',K,'in full: mean %.2f (%.1f/%.1f/%.1f)'%f(a),'| matched %.2f (%.1f/%.1f/%.1f)'%f(e),flush=True)
