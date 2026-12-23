import sys;from eulib import *
d=sys.argv[1];sub=np.arange(0,len(la),41);b,g=load(d,sub);SLA,SLO=la[sub],lo[sub];q=xy[sub];val=b@W3;mb=b.max(2)
for n,I in {'49':np.arange(49),'25':np.arange(0,49,2)}.items():
    brown=g[I].any(0)
    for v in VIEWS:
        inv=np.where(within(v,SLA,SLO))[0];ok=inv[~brown[inv]];ex=val[I][:,ok].mean(0);out=[]
        P=[[] for _ in range(3)];near=[];lin=[];miss=[];fl=[]
        for seed in range(5):
            rng=np.random.default_rng(seed);c=ok[spread(q[ok],16,rng)]
            # colouring straight from the 16 exact values
            D=np.linalg.norm(q[ok][:,None]-q[c][None],axis=2);yv=val[I][:,c].mean(0);w=1/(D**2+25);e0=(w*yv).sum(1)/w.sum(1);near.append(100*(step(e0)==step(ex)).mean())
            # 16 values + three places of the list as covariates would need searches; the smooth surface alone:
            K=lambda x,y:np.exp(-np.linalg.norm(x[:,None]-y[None],axis=2)/300);k=K(q[c],q[c])+.05*np.eye(16);lin.append(100*(step(yv.mean()+K(q[ok],q[c])@np.linalg.solve(k,yv-yv.mean()))==step(ex)).mean())
            for z,(m,kk) in enumerate(((4,4),(6,6),(8,8))):
                cc=c[:m];Z=b[I][:,cc].transpose(1,2,0).reshape(-1,len(I)).astype(float);ch,ww,_=fit(Z,xy[L[I]],kk,rng);es=ww.astype('f4')@val[I][ch][:,ok];P[z].append(100*(step(es)==step(ex)).mean())
            seen=g[I][ch][:,inv].any(0);tr=brown[inv];mx=mb[I][ch][:,inv].max(0);exc=max(0,(mb[I][:,c[:8]].max(0)-mb[I][ch][:,c[:8]].max(0)).max())
            miss.append(100*(tr&~seen).mean());fl.append([(100*(tr&~seen&~(mx+exc>T)).mean(),100*(~tr&~seen&(mx+exc>T)).mean()) for T in (900,1080,1200)])
        print(f"{d} {n} {v}: 16 values alone {np.mean(near):.0f}/{np.mean(lin):.0f}% | 4+4 {np.mean(P[0]):.1f} ({min(P[0]):.1f}) 6+6 {np.mean(P[1]):.1f} ({min(P[1]):.1f}) 8+8 {np.mean(P[2]):.1f} ({min(P[2]):.1f}) | brown {100*tr.mean():.1f} missed {np.mean(miss):.2f}; left/false flag at 900,1080,1200: {' '.join('%.2f/%.1f'%tuple(x) for x in np.mean(fl,0))}",flush=True)
