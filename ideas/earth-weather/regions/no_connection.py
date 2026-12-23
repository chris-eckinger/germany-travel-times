import sys;from eulib import *
d=sys.argv[1];sub=np.arange(0,len(la),41);b,g=load(d,sub);SLA,SLO=la[sub],lo[sub];q=xy[sub];val=b@W3;mb=b.max(2)
of=np.frombuffer(open(S+'all/tiles.bin','rb').read(35166776+4*4395814),'<i4',4395814,35166776);ns=np.diff(of)[sub]
alone=g.all(0)  # no use at all: every place out of reach
for n,I in {'49':np.arange(49),'25':np.arange(0,49,2)}.items():
    brown=g[I].any(0)
    for v in VIEWS:
        inv=np.where(within(v,SLA,SLO))[0];cand=inv[(ns[inv]>=4)];r={e:[] for e in (0,1,2,3)};used=[]
        for seed in range(6):
            rng=np.random.default_rng(seed);c=cand[spread(q[cand],16,rng)]
            useful=c[~g[I][:,c].all(0)][:8];m=len(useful);used.append(m)          # searched one after the other; those out of reach of all are useless
            clean=useful[~g[I][:,useful].any(0)]
            if len(clean)<4:continue
            Z=b[I][:,clean].transpose(1,2,0).reshape(-1,len(I)).astype(float);ch,ww,_=fit(Z,xy[L[I]],8,rng);es=ww.astype('f4')@val[I][ch]
            # remote places: most gaps at the control tiles, then the longest hours there
            late=g[I][:,useful].sum(1)*1e5+mb[I][:,useful].mean(1);order=[i for i in np.argsort(-late) if i not in ch]
            for e in r:
                s=list(ch)+order[:e];seen=g[I][s][:,inv].any(0);tr=brown[inv];good=~tr&~seen;ex=val[I][:,inv].mean(0)
                left=np.array(order[e:]);mx=mb[I][s][:,inv].max(0);exc=(mb[I][left][:,useful].max(0)-mb[I][s][:,useful].max(0)).max()
                fr=[((tr&~seen&~(mx+exc>T)).mean()*100,(~tr&~seen&(mx+exc>T)).mean()*100) for T in (1200,1320)]
                r[e].append((100*(step(es[inv])==step(ex))[good].mean(),100*(tr&~seen).mean(),*np.ravel(fr)))
        print(d,n,v,'brown %.1f, for all %.1f; controls useful %.1f'%(100*brown[inv].mean(),100*g[I][:,inv].all(0).mean(),np.mean(used)),'|',' | '.join('+%d: %.1f%% missed %.2f (max %.2f) T1200 %.2f/%.1f T1320 %.2f/%.1f'%(e,np.mean([y[0] for y in x]),np.mean([y[1] for y in x]),max(y[1] for y in x),*np.mean(x,0)[2:]) for e,x in r.items() if x),flush=True)
