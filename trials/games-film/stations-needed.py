# Which stations the coarse tiles need, and kept detail for one new place (10 at random).
#     python3 stations-needed.py FOLDER
# FOLDER holds in/tiles.bin (export_inputs.mjs), full0.bin and full1.bin (many.c, 0 to and 1 from the places), groups.bin, groups6.bin, groups5.bin (groups.cjs, resolution 7, 6, 5); fewer-tiles.py writes sub.bin, sub6.bin, sub5.bin
import numpy as np,struct,sys
S=sys.argv[1]+'/';b=open(S+'in/tiles.bin','rb').read()
def get(w):
    for i in range(struct.unpack_from('<I',b,12)[0]):
        a=64+40*i
        if b[a:a+24].rstrip(b'\0').decode()==w: c,o=struct.unpack_from('<II',b,a+28);return np.frombuffer(b,{1:np.uint8,2:np.uint16,4:np.int32}[b[a+24]],c,o)
off,st=get('access_offsets'),get('access_stations');print('stations with walks',len(np.unique(st)))
for r in('','6','5'):
    s=np.fromfile(S+f'sub{r}.bin',np.int32);u=np.unique(np.concatenate([st[off[t]:off[t+1]] for t in s]));print('res',r or 7,len(s),'tiles need',len(u),'stations =%.1f%%'%(100*len(u)/len(np.unique(st))))
BORD=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080]);col=lambda v:np.digitize(v,BORD);rng=np.random.default_rng(3);n=1619098
for d in(1,0):
    F=np.memmap(S+f'full{d}.bin',np.float32).reshape(-1,n)
    for r in('','6','5'):
        g=np.fromfile(S+f'groups{r}.bin',np.int32);s=np.fromfile(S+f'sub{r}.bin',np.int32);at=np.empty(g.max()+1,np.int32);at[g[s]]=np.arange(len(s));to=s[at[g]];R={1:[],3:[]};W={1:[],3:[]}
        for p in rng.permutation(49)[:10]:
            v=np.asarray(F[p]);ok=v<600;ok[s]=False;o=[q for q in rng.permutation(49) if q!=p]
            for k in(1,3): D=np.mean([F[q]-F[q][to] for q in o[:k]],0);e=v[to]+D;R[k].append(100*(col(e)==col(v))[ok].mean());W[k].append(np.percentile(abs(e-v)[ok],90))
        print('one new place, direction',d,'res',r or 7,' '.join('detail of %d: right %.1f (worst %.1f), 9 of 10 below %.1f'%(k,np.mean(R[k]),min(R[k]),np.mean(W[k])) for k in R),flush=True)
