"""prepare.py DUMP INDEX WORK [first n]: the list of large tiles in the page's order (by region, then place in it), and the destinations of destinations.txt (map cells, H3) as
tile numbers of this dump. INDEX is index.json of the page's region folder. A destination that is no longer a tile stops the program."""
import numpy as np,json,sys,os
D,I,W=sys.argv[1]+'/',sys.argv[2],sys.argv[3]+'/';f=lambda n,t:np.fromfile(D+n,t);hi,lo=f('tile_high.Uint32Array','u4'),f('tile_low.Uint32Array','u4');to=f('tile_accessOffsets.Uint32Array','u4').astype('i8')
cells=[r['cell'] for r in json.load(open(I))['regions']];key={int(c[:-8],16)&0x000FFFF0:i for i,c in enumerate(cells)};u,inv=np.unique(hi&0x000FFFF0,return_inverse=True);reg=np.array([key.get(int(x),-1) for x in u])[inv];pos=((hi&0xF).astype('i8')<<14)|(lo>>18)
assert (reg>=0).all(),'%d tiles belong to no region of the page'%(reg<0).sum()
o=np.lexsort((pos,reg));r7=reg[o].astype('i8')<<12|pos[o]>>6;a=o[np.r_[True,r7[1:]!=r7[:-1]]];np.save(W+'large_region.npy',reg[a]);np.r_[len(a),a].astype('i4').tofile(W+'large.tiles');np.save(W+'large.npy',a)
cell=hi.astype('u8')<<np.uint64(32)|lo;s=np.argsort(cell);want=np.array([int(x,16) for x in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'destinations.txt')).read().split()],'u8');at=np.minimum(np.searchsorted(cell[s],want),len(s)-1);there=cell[s[at]]==want
assert there.all(),'destinations that are no tile any more: %s'%[hex(int(x)) for x in want[~there]]
t=s[at][:int(sys.argv[4]) if len(sys.argv)>4 else None];np.r_[len(t),t].astype('i4').tofile(W+'dest.places');n=np.diff(to)==0;print('tiles',len(hi),'large tiles',len(a),'of them without a walk to a stop',n[a].sum(),'| destinations',len(t),'without',n[t].sum())
