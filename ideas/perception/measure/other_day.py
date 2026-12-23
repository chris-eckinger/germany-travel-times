# What the preset "Mon-Thu" leaves unsaid about Sunday: homes around big cities.  python3 other_day.py <folder with from/*.u16, lat.i32, lon.i32, residents.u32> <folder with the same for Sunday>
import numpy as np, sys, os
S,D=sys.argv[1:3]; LO,HI=(int(v) for v in (sys.argv[3:5] or (20,60))); pop=np.fromfile(S+'/residents.u32',np.uint32); k=np.flatnonzero(pop>0); p=pop[k].astype(float)
w=np.zeros(24); w[6:10]=.5; w[10:16]=1/6; w[16:20]=.5; w/=w.sum()
def q(v,g,at): o=np.argsort(v); c=np.cumsum(g[o])/g.sum(); return [v[o][np.searchsorted(c,a)] for a in at]
def mean(f):
    x=np.fromfile(f,np.uint16).reshape(-1,24)[k].astype(np.float32); return x@w, (x[:,6:20]>=1440).any(1)
print('city | residents in the range (preset 20 to 60 min Mon-Thu), million | extra minutes on Sunday: middle (8 of 10) | over 30 more | next colour or worse || homes of 40-45 min: middle (8 of 10) on Sunday | two of them drawn: over 30 apart on Sunday')
edge=np.array([0,30,60,120,360,1440,1e9]); allx=[]; r=np.random.default_rng(1); al=[]
for f in sorted(os.listdir(D)):
    if not f.endswith('.u16'): continue
    a,_=mean(f'{S}/from/{f}'); b,gap=mean(f'{D}/{f}'); m=(a>=LO)&(a<HI); e=b[m]-a[m]; g=p[m]; h=(a>=40)&(a<45); B,G=b[h],p[h]
    i,j=(r.choice(len(B),20000,p=G/G.sum()) for _ in range(2)); apart=np.mean(abs(B[i]-B[j])>30); n=q(e,g,(.5,.1,.9)); s=q(B,G,(.5,.1,.9))
    worse=(np.digitize(b[m],edge)>np.digitize(a[m],edge)); row=(g.sum()/1e6,100*(g*(e>30)).sum()/g.sum(),100*(g*worse).sum()/g.sum(),100*apart); al.append((*row,n[0],s[2]-s[1]))
    print(f"{f[:-4]:12} | {row[0]:.2f} | {n[0]:.0f} ({n[1]:.0f} to {n[2]:.0f}) | {row[1]:.0f}% | {row[2]:.0f}% || {s[0]:.0f} ({s[1]:.0f} to {s[2]:.0f}) | {row[3]:.0f}%")
x=np.array(al); print('middle of the cities:',np.round(np.median(x,0),1),' lowest',np.round(x.min(0),1),' highest',np.round(x.max(0),1))
