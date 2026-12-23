import numpy as np,sys,time,re
src=open('fit.py').read()
D='eofeu/';keep=np.load(D+'keep.npy');n=len(keep);W=np.array([.4,.2,.4,0],'f4')
rd=lambda p,k,m:np.concatenate([np.fromfile(f'{D}{p}{i}','<u2').reshape(-1,m,4) for i in range(k)]).astype('f4')@W/40
rep,land,test,fine=[np.loadtxt(D+x).astype(int) for x in ('reps','land','test','fine')];nf=len(fine);nt=len(test)
F,T=rd('F',4,n),rd('T',4,n);L1,L0,Q=rd('L1',2,nf),rd('L0',2,nf),rd('Q',4,nf)
full=np.fromfile(D+'cell7.bin','<i4');back=np.full(full.max()+1,-1);back[keep]=np.arange(n);cell=back[full]
b=open('all/tiles.bin','rb').read();N=len(full);la=np.frombuffer(b,'<i4',N,264)/1e7;lo=np.frombuffer(b,'<i4',N,17583520)/1e7
print('box',la.min(),la.max(),lo.min(),lo.max());a_,o_=np.radians(la[rep]),np.radians(lo[rep]);X=(6371*np.stack([np.cos(a_)*np.cos(o_),np.cos(a_)*np.sin(o_),np.sin(a_)],1)).astype('f4')
lc,tc,fc=cell[land],cell[test],cell[fine];print('unknown cells',(lc<0).sum(),(tc<0).sum(),(fc<0).sum())
B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440.]);st=lambda v:np.searchsorted(B,v,'left')
K=np.array([0,2,5,10,15,20,30,40,60,80,110,150,200,300,450,700,1200,2000.]);dist=lambda a,b:np.linalg.norm(X[a][:,None]-X[b][None],axis=2)
rng=np.random.default_rng(1);good=(lc>=0)&((F<1300).mean(1)>.5)&((T<1300).mean(1)>.5);print('landmarks used',good.sum());F,T,lc=F[good],T[good],lc[good]
ok=np.where((F<1300).mean(0)>.9)[0]
exec(src[src.index('def solve'):src.index('def quant')])
g40=good[:40];l0,l1=L0[g40],L1[g40];k=len(l0);sel=np.r_[np.zeros(nt,bool),np.ones(nf-nt,bool)]&(fc>=0)
for r in map(int,sys.argv[1:]):
    t0=time.time();gg,V,U=model(r,60);r0=np.median(l0-T[:k][:,fc],0);dt=np.median(l1-F[:k][:,fc],0);off=np.round((r0+dt)/8)*4
    E=U[tc]@V[fc,1:].T+V[fc,0]+np.interp(dist(tc,fc),K,gg)+off+off[:nt,None]
    e,x=E[:,sel],Q[:,sel];m=(x<1300);p=np.arange(nt-49);i=np.arange(nt-49,nt);h=(st(e)==st(x));one=h[p][m[p]].mean();w=[h[j][m[j]].mean() for j in p if m[j].any()]
    al=lambda s:(lambda q:(st(e[s].mean(0))==st(x[s].mean(0)))[q].mean())(m[s].all(0))
    r2=np.random.default_rng(3);c=[r2.choice(p,8,replace=False) for _ in range(60)];c=[al(s) for s in c if m[s].all(0).mean()>.5]
    print(f'{r}: one {100*one:.1f} worst {100*min(w):.0f}, middle error {np.median(np.abs(e-x)[p][m[p]]):.0f} | '+' '.join('%s %.0f'%(q,100*h[p][m[p]&(x[p]>=a)&(x[p]<b_)].mean()) for q,a,b_ in(('<1h',0,60),('1-2h',60,120),('2-4h',120,240),('4-6h',240,360),('6-12h',360,720),('>12h',720,1300)))+f' | 8 random: {100*np.mean(c):.1f} worst {100*min(c):.0f} ({len(c)}) | 49 cities {100*al(i):.1f} on {100*m[i].all(0).mean():.0f}% of tiles; mean error {np.abs(e[i].mean(0)-x[i].mean(0))[m[i].all(0)].mean():.1f} | commonest colour, one place {100*np.mean([np.bincount(st(x[j][m[j]])).max()/m[j].sum() for j in p if m[j].any()]):.0f} | {time.time()-t0:.0f} s',flush=True)
    for nm,s in (('8 cities spread',np.arange(nt-49,nt,6)[:8]),('25 cities',np.arange(nt-49,nt,2)[:25])):print('   ',nm,f'{100*al(s):.1f}')
