import numpy as np
exec(open('look.py').read().split("def cmp")[0])
O=np.fromfile('orig',np.int32);E=[]
for i,j in((0,2),(1,3)):
    lo=np.minimum(M[i],M[j]);u=(lo>30)&(lo<480);d=np.where(u,M[j]-M[i],np.nan);sh=np.nanmean(abs(d)>0,1);bad=np.nanmean(d,1);k=np.argsort(bad)[:3];print('starts whose own trips changed most',[(name(O[q]),bad[q].round(1)) for q in k],'middle start',np.median(bad).round(2))
    few=u.sum(0)<5;x=np.nanmedian(d,0);x[few]=np.nan;E.append(x)
a,b=E;ok=np.isfinite(a+b)&(c.max(0)>=10);S=np.where(np.sign(a)==np.sign(b),np.sign(a)*np.minimum(abs(a),abs(b)),0);r=(c[2]+c[3]+1)/(c[0]+c[1]+1)
for t in(5,10,30): k=ok&(abs(S)>=t);print('median over starts',t,'min: better',(ok&(S<=-t)).sum(),'worse',(ok&(S>=t)).sum(),'calls within 10%',((r[k]>.9)&(r[k]<1.1)).mean().round(2))
