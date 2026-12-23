"""python3 rank_lists.py W: how many tiles would be ranked, in Germany (W/in) and in all countries (W/all); random blocks of 128 neighbouring tiles for timing; for all countries the tiles to be judged and the well-spread destinations. Writes to W/rank."""
import sys,struct,numpy as np
S=sys.argv[1]
def stream(path,name):
    b=np.memmap(path,'u1','r'); n=struct.unpack('<I',b[12:16].tobytes())[0]
    for e in range(n):
        at=64+40*e; h=b[at:at+40].tobytes()
        if h[:24].rstrip(b'\0').decode()==name:
            cnt,off=struct.unpack('<II',h[28:36]); return b,cnt,off
def i32(path,name): b,c,o=stream(path,name); return np.frombuffer(b[o:o+4*c].tobytes(),'<i4')
def u16(path,name): b,c,o=stream(path,name); return np.frombuffer(b[o:o+2*c].tobytes(),'<u2')
rng=np.random.default_rng(3)
for d in('in','all'):
    f=f'{S}/{d}/tiles.bin'; la=i32(f,'latitude_e7'); w=i32(f'{S}/{d}/population.bin','population'); off=i32(f,'access_offsets'); se=u16(f,'access_seconds')
    near=np.zeros(len(la),bool); has=np.diff(off)>0; near[has]=np.minimum.reduceat(se,off[:-1][has])<=600
    print(d,len(la),'tiles, residents',w.sum(),'inhabited',(w>0).sum(),'inhabited or a stop within 10 min on foot',((w>0)|near).sum(),'with any stop',has.sum())
    live=np.flatnonzero((w>0)|near); B=128; pick=rng.choice(len(live)//B,16,replace=False); np.savetxt(f'{S}/rank/blocks_{d}',np.concatenate([live[p*B:p*B+B] for p in pick]),'%d')
    lon=i32(f,'longitude_e7'); T=np.c_[la/1e7,lon/1e7*np.cos(np.radians(50))]; q=w/w.sum()
    if d=='all':
        judged=np.r_[rng.choice(len(w),60,replace=False,p=q),rng.choice(np.flatnonzero(w),20,replace=False)]; np.savetxt(f'{S}/rank/judged_all',judged,'%d')
        g=((T-T.min(0))/np.ptp(T,axis=0).max()*65535).astype('u8'); x,y=g.T.copy(); D=np.zeros(len(T),'u8'); s=np.uint64(32768); one=np.uint64(1)
        while s>0:
            rx,ry=((x&s)>0).astype('u8'),((y&s)>0).astype('u8'); D+=s*s*((np.uint64(3)*rx)^ry); flip=ry==0; back=flip&(rx==1); x[back]=65535-x[back]; y[back]=65535-y[back]; x[flip],y[flip]=y[flip],x[flip].copy(); s>>=one
        o=np.argsort(D); along=np.cumsum(w[o].astype(float))/w.sum(); u=(rng.random()+np.arange(512)*(5**.5-1)/2)%1; np.savetxt(f'{S}/rank/golden_all',o[np.searchsorted(along,u)],'%d')
