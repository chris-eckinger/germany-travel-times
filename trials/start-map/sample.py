"""sample.py DATA OUT PARTS PER_PART: destinations drawn by residents. Each part is a sample of its own, spread evenly over all countries: residents are lined up country by
country, along the map cells, and every n-th is taken from a random start. The parts follow each other in the list, so that a run can stop after any of them."""
import numpy as np,json,sys
D,O,G,N=sys.argv[1]+'/',sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);f=lambda n,t:np.fromfile(D+n,t)
hi,lo=f('tile_high.Uint32Array','u4').astype('u8'),f('tile_low.Uint32Array','u4').astype('u8');pop=f('tile_population.Uint32Array','u4').astype('f8');to=f('tile_accessOffsets.Uint32Array','u4').astype('i8');ts=np.memmap(D+'tile_accessStations.Int32Array','i4','r')
P=json.load(open(D+'meta.json'))['parts'];stop=np.diff(to)>0;fs=np.zeros(len(pop),'i8');fs[stop]=ts[to[:-1][stop]];land=np.searchsorted([p['offset'] for p in P],fs,'right')-1;land[~stop]=99
print('residents %.1f million, in tiles without any stop in reach %.2f'%(pop.sum()/1e6,pop[~stop].sum()/1e6))
for c,p in enumerate(P):print(p['key'],round(pop[land==c].sum()/1e6,1),end=', ')
o=np.lexsort((hi<<np.uint64(32)|lo,land));cum=np.cumsum(pop[o]);r=np.random.default_rng(24);out=[]
for g in range(G):
    x=(r.random()+np.arange(N))*cum[-1]/N;pick=o[np.searchsorted(cum,x,'right')];out.append(r.permutation(pick))
out=np.concatenate(out).astype('i4');np.r_[len(out),out].astype('i4').tofile(O);print('\ndestinations',len(out),'different',len(np.unique(out)),'by country',{p['key']:int((land[out]==c).sum()) for c,p in enumerate(P)})
