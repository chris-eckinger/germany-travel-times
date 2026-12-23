import numpy as np,sys,os
E='../europe/';O=sys.argv[1]+'/'
num=np.fromfile(O+'numbers.i4','<i4');off=np.fromfile(O+'offsets.i4','<i4');part=np.fromfile(O+'part.i4','<i4');K=len(off)-1
to=np.fromfile(E+'tile_accessOffsets.Uint32Array','<u4').astype(np.int64);ts=np.fromfile(E+'tile_accessStations.Int32Array','<i4');tw=np.fromfile(E+'tile_accessSeconds.Uint16Array','<u2')
n=len(to)-1;ln=np.diff(to);own=np.repeat(np.arange(n,dtype=np.int32),ln);reg=part[ts];loc=num[ts]-off[reg]
first=np.full(n,-1);ok=ln>0;first[ok]=reg[to[:-1][ok]]
seam=np.zeros(n,bool);seam[own[reg!=first[own]]]=True
print('tiles',n,'without stations',int((~ok).sum()),'seam',int(seam.sum()))
eg=np.where(seam[own],K,reg)
def write(name,tiles,lens,st,se,extra=()):
    a=[np.array([len(tiles),len(st)]+[len(x) for x in extra],'<i4'),tiles.astype('<i4'),np.concatenate([[0],np.cumsum(lens)]).astype('<i4'),st.astype('<i4'),se.astype('<i4')]+[np.asarray(x,'<i4') for x in extra]
    open(O+name,'wb').write(b''.join(x.tobytes() for x in a))
order=np.argsort(eg,kind='stable');cut=np.searchsorted(eg[order],np.arange(K+2))
for r in range(K):
    i=order[cut[r]:cut[r+1]];t=own[i];u,c=np.unique(t,return_counts=True);write('tiles-%02d.i4'%r,u,c,loc[i],tw[i])
i=order[cut[K]:cut[K+1]];t=own[i];u,c=np.unique(t,return_counts=True);g=num[ts[i]];us,inv=np.unique(g,return_inverse=True)
r=np.searchsorted(off,us,side='right')-1;write('tiles-seam.i4',u,c,inv,tw[i],(us-off[r],r))
print('seam stations',len(us))
