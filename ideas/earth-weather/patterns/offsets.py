import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from same_test import *
z=np.load('eof/m32_60.npz');gg,V,U=z['g'],z['V'],z['U'];base=U[tc]@V[fc,1:].T+V[fc,0]+np.interp(dist(tc,fc),K,gg)
ent=lambda q:(lambda p:-(p*np.log2(p)).sum())(np.unique(q,return_counts=True)[1]/len(q))
al=np.r_[np.arange(nt,nf)];r0=np.median(L0-T[:100][:,fc],0)
print('offset spread, quantiles 5 25 50 75 95: from tile',np.quantile(r0[al],[.05,.25,.5,.75,.95]).round(1),'to tile',np.quantile(dt[al],[.05,.25,.5,.75,.95]).round(1),'agreement of both',np.corrcoef(r0[al].clip(-60,120),dt[al].clip(-60,120))[0,1].round(3))
both=(r0+dt)/2
for nm,a,b_ in (('no tile offset',0*dt,dp),('place side only from the same number',0*dt,both[:nt]),('one number for both',both,both[:nt]),('two numbers',dt,dp)):
    for s in (0,2,4,8):
        q=(lambda v:np.round(v/s)*s) if s else (lambda v:v)
        if s and nm!='one number for both':continue
        E=base+q(a)+q(b_)[:,None];e,x=E[:,sel],Q[:,sel];h=st(e)==st(x);i=np.arange(160,nt);r2=np.random.default_rng(3);l=np.mean([(st(e[j].mean(0))==st(x[j].mean(0))).mean() for j in [r2.choice(160,8,replace=False) for _ in range(60)]])
        print(f'{nm}, rounded to {s} min: one {100*h[:160].mean():.1f} list of 8 {100*l:.1f} ESN {100*(st(e[i].mean(0))==st(x[i].mean(0))).mean():.1f}'+(f', bits per tile {ent(q(both[al])):.2f} = {ent(q(both[al]))*1619098/8/1e6:.2f} MB before neighbours are used' if s else ''))
