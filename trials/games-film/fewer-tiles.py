# Kept detail for 49 places with fewer and fewer coarse tiles, 3 places in full, and the order of sharpening on top of it.
#     python3 fewer-tiles.py FOLDER DIRECTION
# FOLDER holds in/tiles.bin (export_inputs.mjs), full0.bin and full1.bin (many.c, 0 to and 1 from the places), groups.bin, groups6.bin, groups5.bin (groups.cjs, resolution 7, 6, 5); fewer-tiles.py writes sub.bin, sub6.bin, sub5.bin
import numpy as np,sys
S=sys.argv[1]+'/';BORD=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080]);col=lambda v:np.digitize(v,BORD)
d=sys.argv[2];n=1619098;F=np.memmap(S+f'full{d}.bin',np.float32).reshape(-1,n);ex=np.mean(F,0);tri=[[5,20,40],[1,17,33],[8,25,46]]
for r in('','6','5'):
    g=np.fromfile(S+f'groups{r}.bin',np.int32);_,s=np.unique(g,return_index=True);s=np.sort(s).astype(np.int32)
    s.tofile(S+f'sub{r}.bin')
    at=np.empty(g.max()+1,np.int32);at[g[s]]=np.arange(len(s));to=s[at[g]];ok=ex<600;ok[s]=False
    for t in tri:
        e=ex[to]+np.mean([F[p]-F[p][to] for p in t],0);off=abs(e-ex)[ok];w=(col(e)!=col(ex))&ok
        # sharpening order in blocks of 128 tiles: doubt = exp(-gap/spread of the detail between the 3 places)
        sp=np.std([F[p]-F[p][to] for p in t],0);gap=np.abs(e[:,None]-BORD).min(1);b=np.arange(n)//128;bad=np.bincount(b,w)
        left=lambda o:'/'.join('%.0f'%(100-100*np.cumsum(bad[o])[int(len(o)*q)-1]/bad.sum()) for q in(.05,.1,.25))
        A=np.bincount(b,np.exp(-gap/np.maximum(sp,.3)));B=np.bincount(b,np.exp(-gap/2))
        print(d,'res',r or 7,'coarse %d (%.2f%%)'%(len(s),100*len(s)/n),'right %.2f%% med %.2f p90 %.1f p99 %.1f'%(100-100*w.sum()/ok.sum(),np.median(off),*np.percentile(off,(90,99))),'| wrong left after 5/10/25%% exact: spread of 3 %s, fixed 2 min %s, best %s'%(left(np.argsort(-A)),left(np.argsort(-B)),left(np.argsort(-bad))),flush=True)
