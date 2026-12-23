import sys
from scan import *
rng=np.random.default_rng(1)
for c in sys.argv[1:]:
    x=load(c);N=len(x['la']);r,k,tr,fh,h=x['ride'],x['km'],x['trip'],x['fh'],x['h'];z=r==0
    last=np.r_[tr[1:]!=tr[:-1],True]
    st=z&~np.r_[False,z[:-1]&(tr[1:]==tr[:-1])];a=np.flatnonzero(st);en=np.flatnonzero(z&np.r_[~z[1:]|(tr[1:]!=tr[:-1]),True])
    ck=np.r_[0,np.cumsum(k)];cr=np.r_[0,np.cumsum(r+x['dwell'])]
    D=ck[en+1]-ck[a];bad=D>=3
    # reference: usual ride per hop pair from trips outside runs >=1.5 km
    inrun=np.zeros(len(r)+1,int);b2=D>=1.5;np.add.at(inrun,a[b2],1);np.add.at(inrun,np.minimum(en[b2]+2,len(r)),-1);ok=np.cumsum(inrun)[:-1]==0
    key=x['fr']*N+x['to'];o=np.lexsort((r[ok],key[ok]));K=key[ok][o];V=r[ok][o];u,i0,n=np.unique(K,return_index=True,return_counts=True);
    cs=np.r_[0,np.cumsum(V)];mean=(cs[i0+n]-cs[i0])/n
    def ref(kk):j=np.searchsorted(u,kk);j=np.minimum(j,len(u)-1);return np.where(u[j]==kk,mean[j],np.nan)
    # filled rides
    speed=np.median(k[ok&(r>0)&(k>.3)]/r[ok&(r>0)&(k>.3)]);sh=[];src=[0,0];mode=[];tot=[];T=[];tail=0
    for s,e in zip(a[bad],en[bad]):
        w=np.arange(s,e+1)
        if last[e]: tail+=1;continue
        w=np.arange(s,e+2);q=ref(key[w]);m=np.isnan(q);src[0]+=(~m).sum();src[1]+=m.sum();q=np.where(m,k[w]/speed,q)+1
        q=np.cumsum(q)/q.sum();avail=r[e+1];d=q[:-1]*avail;sh.append(d.max()/60);tot.append(avail/60);T.append((tr[s],s,e))
    sh=np.array(sh);print(f"{c}: runs {bad.sum()} (end of trip {tail}); trips {len(set(t[0] for t in T))} of {len(h)}; shown too early by, middle {np.median(sh) if len(sh) else 0:.1f} min, max {sh.max() if len(sh) else 0:.1f}; >=3 min {(sh>=3).sum()} >=5 min {(sh>=5).sum()}; hops from other trips {src[0]} by distance {src[1]}")
    # hidden test: normal trips, windows of 6 hops, keep only total
    good=np.flatnonzero(ok[:-6]&(tr[:-6]==tr[6:])&(ck[6:-1]-ck[:-7]>=3)[:len(tr)-6]);good=rng.choice(good,min(20000,len(good)),False);E=[];F=[];G=[]
    for s in good:
        w=np.arange(s,s+6)
        if not ok[w].all():continue
        t=np.cumsum(r[w]);j=np.searchsorted(u,key[w]);nn=n[j];q=np.where(nn>1,(mean[j]*nn-r[w])/np.maximum(nn-1,1),k[w]/speed)+1;p=np.cumsum(q)/q.sum()*t[-1];y=np.cumsum(k[w]+.01);y=y/y[-1]*t[-1]
        E.append(np.abs(p-t)[:-1].max());F.append(np.abs(y-t)[:-1].max());G.append(t[:-1].max())
    print('  hidden test, largest error in window, min: all-at-start %.1f | by distance %.1f | from other trips %.1f'%tuple(np.median(v)/60 for v in(G,F,E)),'95%%: %.1f %.1f %.1f'%tuple(np.percentile(v,95)/60 for v in(G,F,E)))
    for i in np.argsort(-sh)[:6 if c!='germany' else 12]:
        t,s,e=T[i];print('   ',round(sh[i],1),'min',round(ck[e+1]-ck[s],1),'km',e-s+1,'stops mode',int(x['t']['trip_mode'][t]),int(x['t']['trip_start_time'][t])//60,'|',name(x['s'],x['fr'][s]),'->',name(x['s'],x['to'][e]),'->',name(x['s'],x['to'][e+1]),round(tot[i]),'min')
