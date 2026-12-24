"""make_city_files.py WORK INDEX TIMES OUT BANDS...: the minutes to the nearest city as one file per band. TIMES<band>.0 are the times of nearest_goal.c for all tiles of the export in WORK/dump.
cities-<band>.bin: deflated, one byte per tile, tiles in the order of the page's shapes: region by region as in index.json, in each by place in the tree.
0: up to 5 minutes, 1: up to 10, ... 23: up to 120, 24: more or no connection."""
import numpy as np,json,sys,zlib,os
W,I,T,O=sys.argv[1]+'/',*sys.argv[2:5];f=lambda n:np.fromfile(W+'dump/'+n,'u4');hi,lo=f('tile_high.Uint32Array'),f('tile_low.Uint32Array');pop=f('tile_population.Uint32Array').astype(float)
R=json.load(open(I))['regions'];key={int(r['cell'][:-8],16)&0x000FFFF0:i for i,r in enumerate(R)};u,v=np.unique(hi&0x000FFFF0,return_inverse=True);reg=np.array([key[int(x)] for x in u])[v];o=np.lexsort((((hi&0xF).astype('i8')<<14)|(lo>>18),reg));os.makedirs(O,exist_ok=True)
assert (np.bincount(reg,minlength=len(R))==[r['tiles'] for r in R]).all(),'the regions of the index hold other tiles'
least=None
for b in sys.argv[5:]:
    t=np.fromfile(f'{T}{b}.0','u2')/10;assert len(t)==len(o);k=np.where(t>120,24,np.maximum(np.ceil(t/5)-1,0)).astype('u1');d=zlib.compress(k[o].tobytes(),9);open(f'{O}/cities-{b}.bin','wb').write(d);least=t if least is None else np.minimum(least,t)
    print(f'{b:>7}: {len(d)/1e6:.2f} MB; residents within 30, 60, 120 minutes',*(f'{pop[t<=m].sum()/pop.sum():.0%}' for m in (30,60,120)),'; tiles within 120',f'{(t<=120).mean():.0%}')
print(' any band: residents within 30, 60, 120',*(f'{pop[least<=m].sum()/pop.sum():.0%}' for m in (30,60,120)))
