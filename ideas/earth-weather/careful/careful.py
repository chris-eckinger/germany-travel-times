# careful.py WORK : a first estimate that is wrong should rather be too slow than too quick. What does that cost? Uses the estimates of border-stops/final.py (P.npz: estimate P, true Yt, places x tiles, aw = other regions)
import sys,numpy as np
z=np.load(sys.argv[1]+'/P.npz');P,Y,aw=z['P'],z['Yt'],z['aw'];B=np.array([15,30,40,50,60,90,120,180,240,300,360,480,720,1080,1440]);ok=aw&np.isfinite(P)&np.isfinite(Y);n=len(P)
c=lambda x:np.digitize(x,B);T=c(Y);half=np.arange(n)%2==0;print('pairs',ok.sum(),'relative error: quarter, middle, three quarters',np.quantile((P/Y-1)[ok],[.25,.5,.75]).round(4))
def row(lab,X,sel=slice(None)):
    k=c(X);o=ok[sel];a,b=k[sel][o],T[sel][o];pl=[(k[i][ok[i]]==T[i][ok[i]]).mean() for i in np.arange(n)[sel] if ok[i].sum()>500];q=o&(Y[sel]<360);g,h=k[sel][q],T[sel][q]
    print(f'{lab:30} right {(a==b).mean():.3f} worst place {min(pl):.2f} | shown too quick {(a<b).mean():.3f} too slow {(a>b).mean():.3f} | under 6 h: right {(g==h).mean():.3f} too quick {(g<h).mean():.3f} too slow {(g>h).mean():.3f}')
for s in (0,.005,.01,.015,.02,.03,.05): row(f'estimate + {s:.1%}',P*(1+s))
for m in (2,5,10): row(f'estimate + {m} min',P+m)
# how it looks later: of the tiles that change colour when the exact times come, how many get better?
for s in (0,.01,.02,.03): k=c(P*(1+s))[ok];t=T[ok];ch=k!=t;print(f'+{s:.0%}: tiles that change colour later {ch.mean():.3f}, of them to a quicker one {(t<k)[ch].mean():.2f}')
