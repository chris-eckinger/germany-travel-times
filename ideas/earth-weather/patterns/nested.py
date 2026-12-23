import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from multiplied import *
E=fitm(32,60,30.)+dt+dp[:,None];D=dist(tc,fc)
off=np.round((np.median(L0-T[:100][:,fc],0)+dt)/8)*4;E2=np.round(fitm(32,60,30.)/2)*2+off+off[:nt,None]
x=Q[:,sel];d=D[:,sel]
for nm,e in (('not rounded',E[:,sel]),('one rounded correction per tile',E2[:,sel])):
    for R in (0,30,50,75,100,150):
        m=np.where(d<=R,x,e) if R else e;h=st(m)==st(x);o=~(d<=R) if R else np.ones_like(d,bool);far=h[:160][o[:160]].mean()
        q=x[:160];r2=np.random.default_rng(3);l=[(st(m[j].mean(0))==st(x[j].mean(0))).mean() for j in [r2.choice(160,8,replace=False) for _ in range(60)]];i=np.arange(160,nt)
        print(f'{nm}, exact up to {R} km: whole map one {100*h[:160].mean():.1f} worst {100*h[:160].mean(1).min():.0f} | outside only {100*far:.1f} | <1h {100*h[:160][q<60].mean():.0f} 1-2h {100*h[:160][(q>=60)&(q<120)].mean():.0f} 2-4h {100*h[:160][(q>=120)&(q<240)].mean():.0f} | list 8 {100*np.mean(l):.1f} ESN {100*(st(m[i].mean(0))==st(x[i].mean(0))).mean():.1f} | tiles inside {100*(d[:160]<=R).mean():.0f}%',flush=True)
