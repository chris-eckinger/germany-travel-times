# anchors.py FOLDER plan|test DIRECTION [LOW HIGH] : one ready-made map per hexagon of about 1,770 km2 (H3 4), and 16 numbers per small cell around it
import numpy as np,sys,struct,h3,os
S=sys.argv[1]+'/';what=sys.argv[2]
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);step=lambda v:np.searchsorted(B,v,'left')
DAY=np.zeros(24);DAY[6:22]=1/16
def read(f,want):
    b=open(S+'in/'+f,'rb').read();n=struct.unpack_from('<I',b,12)[0];o={}
    for e in range(n):
        a=64+40*e;nm=b[a:a+24].rstrip(b'\0').decode();c,f=struct.unpack_from('<II',b,a+28)
        if nm in want:o[nm]=np.frombuffer(b,{'access_seconds':'<u2'}.get(nm,'<i4'),c,f)
    return o
t=read('tiles.bin',('latitude_e7','longitude_e7','access_offsets','access_stations','access_seconds'));la,lo=t['latitude_e7']/1e7,t['longitude_e7']/1e7
places=list(map(int,open(S+'esn').read().split()+open(S+'rnd').read().split()));CELL=int(os.environ.get('CELL',6));C='' if CELL==6 else str(CELL)   # CELL=7: small cells of about 5 km2
if what=='plan':
    rides=np.bincount(read('weekday.bin',('hop_arrival_station',))['hop_arrival_station'],minlength=t['access_stations'].max()+1)
    # how well a tile is served: rides at its stops within 10 minutes' walk
    ac=t['access_stations'];near=t['access_seconds']<600;served=np.add.reduceat(np.where(near,rides[ac],0),t['access_offsets'][:-1])*(np.diff(t['access_offsets'])>0)
    c4=np.array([h3.latlng_to_cell(a,b,4) for a,b in zip(la,lo)]);c6=np.array([h3.latlng_to_cell(a,b,CELL) for a,b in zip(la,lo)])
    order=np.lexsort((-served,c4));first=np.r_[True,c4[order][1:]!=c4[order][:-1]];anchor=order[first];np.save(S+'anchors.npy',anchor)
    # the cell of a test place is stood for by its best served tile other than the place itself
    rep=[]
    for p in places:
        i=np.where((c6==c6[p])&(np.arange(len(la))!=p))[0];rep.append(i[served[i].argmax()] if len(i) else p)
    np.save(S+f'rep{C}.npy',np.array(rep));print(len(anchor),'anchors',len(set(c6)),'small cells')
    for k in range(3):open(S+f'an{k}','w').write(' '.join(map(str,anchor[k::3])))
    open(S+f'repl{C}','w').write(' '.join(map(str,rep)))
else:
    d=sys.argv[3];LOW,HIGH=map(float,sys.argv[4:6] or (0,1e5))      # LOW HIGH: the exact tiles lie only so far away (km), and are used themselves up to HIGH
    anchor=np.load(S+'anchors.npy');rep=np.load(S+f'rep{C}.npy');L=lambda f:np.fromfile(S+'out/'+f,'<u2').reshape(-1,19989,24).astype('f4')@DAY
    A=np.empty((len(anchor),19989));[A.__setitem__(slice(k,None,3),L(f'an{d}{k}')) for k in range(3)]
    X=np.concatenate([L(f'ref{d}e'),L(f'ref{d}r')]);R=L(f'rep{C}{d}');T=np.arange(0,len(la),81);rng=np.random.default_rng(1);res=[]
    for i,p in enumerate(places):
        km=lambda q:np.hypot((la[q]-la[p])*110.6,(lo[q]-lo[p])*111.3*np.cos(np.radians(la[p])))
        dx,dy=(lo[T]-lo[p]),(la[T]-la[p]);r=km(T);sec=((np.arctan2(dy,dx*.63)+np.pi)/(np.pi/4)).astype(int)%8+8*(r>150)
        def fitted(a,b,ids):                                     # 16 numbers from the control tiles "ids"
            e=a.copy()
            for s in range(16):
                w=ids[sec[ids]==s]
                e[sec==s]+=np.median((b-a)[w]) if len(w)>2 else np.median((b-a)[ids])
            return np.clip(e,0,1440)
        c=km(anchor).argsort()[:7];ids=rng.choice(19989,2000,replace=False)
        def best(b):                                             # made beforehand: the best of the 7 nearest anchors for this cell
            q=[(np.mean(step(e)!=step(b)),j,e) for j in c for e in [fitted(A[j],b,ids)]];return min(q,key=lambda z:z[0])
        _,j,e_cell=best(R[i]);_,j2,e_own=best(X[i]);ring=np.where((r>=LOW)&(r<HIGH))[0];few=rng.choice(ring,min(64,len(ring)),replace=False)
        e_live=e_cell+np.median((X[i]-e_cell)[few])              # and one number from 64 exact tiles, as soon as they are there
        e_live=np.where(r<HIGH,X[i],e_live) if HIGH<1e4 else e_live   # near by the exact values themselves
        t_=X[i];row=[len(c) and km(anchor[j]).item()]
        for e in (e_cell,e_live,e_own):
            bad=step(e)!=step(t_);row+=[bad.mean(),bad[r<50].mean(),bad[(r>=50)&(r<150)].mean(),bad[r>=150].mean(),(np.abs(step(e)-step(t_))>1).mean(),np.median(np.abs(e-t_)),np.percentile(np.abs(e-t_),99)]
        res.append(row+[np.mean(step(R[i])!=step(t_))]);
        if i==0:keep=[]
        keep.append((e_cell,e_live))
    if os.environ.get('SAVE'):np.save(S+f'live{d}.npy',np.array([k[0] for k in keep],'f4'))   # for best.py
    z=np.array(res);print('dir',d,'distance to the anchor used, middle km',np.median(z[:,0]))
    for g,n in ((slice(0,47),'ESN places'),(slice(47,96),'random tiles')):
        for k,name in enumerate(('numbers of the cell','+ one number from 64 exact tiles','numbers of the tile itself')):
            y=z[g,1+7*k:8+7*k];print(f' {n}, {name}: right colour {100-100*y[:,0].mean():.1f}% (worst place {100-100*y[:,0].max():.1f}), below 50 km {100-100*np.nanmean(y[:,1]):.1f}, 50 to 150 {100-100*np.nanmean(y[:,2]):.1f}, beyond {100-100*y[:,3].mean():.1f}; two or more steps off {100*y[:,4].mean():.2f}%; middle error {y[:,5].mean():.1f} min, 99% within {np.median(y[:,6]):.0f} min (middle place), {y[:,6].max():.0f} (worst)')
    for n in (3,8,47):
        for k,name in ((0,'cell'),(1,'cell + 64 tiles')):
            o=[]
            for _ in range(20):
                i=rng.choice(96,n,replace=False);o.append(np.mean(step(X[i].mean(0))!=step(np.mean([keep[q][k] for q in i],0))))
            print(f' list of {n}, {name}: right colour {100-100*np.mean(o):.1f}% (worst {100-100*np.max(o):.1f})')
