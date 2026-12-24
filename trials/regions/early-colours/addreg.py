import numpy as np,glob
D='work/europe/';to=np.fromfile(D+'tile_accessOffsets.Uint32Array','u4').astype('i8');ts=np.fromfile(D+'tile_accessStations.Int32Array','i4');rg=np.fromfile(D+'part_b.i4','i4')
for f in glob.glob('work/run/*.tiles'):
    t=np.fromfile(f,'i4')[1:];p=np.fromfile(f[:-5]+'places','i4')[1:];r=np.where(to[t]<to[t+1],rg[ts[np.minimum(to[t],len(ts)-1)]],-1);r.astype('i4').tofile(f[:-5]+'treg')
    np.save(f[:-5]+'homes.npy',np.array([sum(1<<int(x) for x in set(rg[ts[to[q]:to[q+1]]])) for q in p],dtype=object),allow_pickle=True)
