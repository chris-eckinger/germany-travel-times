# the stored number from a few control tiles only (searches in the other direction reach all starting tiles at once)
exec(open('packet.py').read().split("acc={k")[0]); names=[q[0] for q in P]
rng=np.random.default_rng(3)
for R in (50,100):
    sz=[];zz=[]
    print('radius',R)
    for col,lab in ((1,'0.8 km'),(2,'2.5 km'),(3,'5 km')):
        for m in (0,4,8,16,32,None):
            A=[];ctl=None
            for c in range(16):
                i=[names.index(f'c{c}'+q) for q in ('','-near','-2.5','-5')];cx,cy=P[i[0]][2]*111.32*np.cos(np.radians(51)),P[i[0]][1]*110.57;d=np.hypot(x-cx,y-cy);k=np.where(d<R)[0];tr=t[i[0]][k];v0=np.round(t[i[col]][k]/5)*5;ss=step(tr)
                if col==1 and m==0: zz.append(len(zlib.compress(np.diff(np.round(tr/5).astype(int),prepend=0).astype(np.int8).tobytes(),9)))
                for rep in range(1 if m in(0,None) else 10):
                    if m==0: sh=0
                    elif m is None: sh=np.median(tr-v0)
                    else:
                        far=np.where(d[k]>10)[0];j=far[rng.choice(len(far),m,False)];sh=np.median(t[i[0]][k[j]]-t[i[col]][k[j]])
                    v=np.maximum(v0+np.round(sh),1);r=step(v)==ss;A.append((r.mean(),(np.abs(step(v)-ss)<=1).mean(),(r*w[k]).sum()/w[k].sum()))
            A=np.array(A);print(f'  prepared start {lab} away, control tiles {m}: right {A[:,0].mean():.3f} worst {A[:,0].min():.2f} one off {A[:,1].mean():.3f} residents {A[:,2].mean():.2f}')
    print('  tiles',len(k),'bytes',int(np.mean(zz)),max(zz))
