"""goal_tiles.py SCRATCH: the goal lists (one H3 id per line) as tile numbers of this export, for nearest_goal.c, and the list of all tiles."""
import numpy as np,sys
S=sys.argv[1]+'/';D=S+'nw/dump/';f=lambda n:np.fromfile(D+n,'u4');c=f('tile_high.Uint32Array').astype('u8')<<np.uint64(32)|f('tile_low.Uint32Array');s=np.argsort(c)
for b in (500,1000,2000,5000,10000,20000,50000,100000,200000,500000,1000000):
    w=np.array([int(x,16) for x in open(S+f'goals/goals-{b}.txt').read().split()],'u8');a=np.minimum(np.searchsorted(c[s],w),len(s)-1);t=s[a];assert (c[t]==w).all();np.r_[len(t),t].astype('i4').tofile(S+f'nw/g{b}')
np.r_[len(c),np.arange(len(c))].astype('i4').tofile(S+'nw/all.tiles')
