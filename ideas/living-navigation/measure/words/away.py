"""Does the quickest way first lead away from the goal? Prepares xy.bin and hx.bin for away.c ('prep'), or reads w.bin."""
import numpy as np, sys
z=np.load('../wd/st.npz'); X,Y=z['X']/1e3,z['Y']/1e3; a=np.load('../../laser/all.npz'); h=np.load('../wd/homes.npy'); lo=a['s_longitude_e7'][h]/1e7; la=a['s_latitude_e7'][h]/1e7; w=a['s_population'][h].astype(float)
off=np.fromfile('homes-off.bin','<i4'); Q=np.fromfile('homes-stop.bin','<i4'); S=np.fromfile('homes-sec.bin','<i4'); f=np.array([off[i]+S[off[i]:off[i+1]].argmin() for i in range(20000)]); u,v=lo-10,la-51
B=np.stack([u**i*v**j for i in range(5) for j in range(5-i)],1); near=S[f]<150; HX=np.stack([B@np.linalg.lstsq(B[near],c[Q[f]][near],rcond=None)[0] for c in (X,Y)],1); e=np.hypot(HX[:,0]-X[Q[f]],HX[:,1]-Y[Q[f]])
if sys.argv[1]=='prep': print('distance home to nearest stop, km',np.percentile(e[near],[50,99])); np.stack([X,Y],1).astype('<f4').tofile('xy.bin'); HX.astype('<f4').tofile('hx.bin'); sys.exit()
A=np.fromfile('w.bin','<f4').reshape(-1,20000,6); G=np.fromfile('goals.bin','<i4')[::4][:len(A)]; ok=A[:,:,0]<1e5; t,km,s2,s5,s10,direct=[A[:,:,i] for i in range(6)]
d=np.hypot(HX[None,:,0]-X[G][:,None],HX[None,:,1]-Y[G][:,None])
for l,m in (('all',ok),('<60 min',ok&(t<60)),('60-120',ok&(t>=60)&(t<120)),('120-240',ok&(t>=120)&(t<240)),('240-480',ok&(t>=240)&(t<480))): print(f'{l:8} n {m.sum():7} | no change {100*direct[m].mean():.0f}% of departures | first ride ends >2 km farther {100*s2[m].mean():.1f}%, >5 {100*s5[m].mean():.1f}%, >10 {100*s10[m].mean():.1f}% | homes where >5 km is usual (over half) {100*(s5[m]>.5).mean():.1f}%, >10 {100*(s10[m]>.5).mean():.1f}%')
o=np.fromfile('../nm-name_offsets.raw','<u4');tx=open('../nm-names_utf8.raw','rb').read();nm=lambda s:tx[o[s]:o[s+1]].decode()
m=ok&(s10>.8)&(t<150)&(w[None]>200); g,i=np.nonzero(m); r=np.random.default_rng(6)
for q in r.permutation(len(g))[:14]: print(f'{nm(Q[f[i[q]]])} -> {nm(G[g[q]])}: {t[g[q],i[q]]:.0f} min, {d[g[q],i[q]]:.0f} km, first ride ends {km[g[q],i[q]]:.0f} km farther')
# next to each other: homes 60-120 min, by how the first ride goes: is the way really the quickest, how much longer is the trip for the distance?
m=ok&(t>=30)&(d>15)&(d<150); 
for lo,hi in ((15,40),(40,80),(80,150)):
    k=m&(d>=lo)&(d<hi); aw=k&(s5>.5); to=k&(s2<.1); print(f'{lo}-{hi} km: first ride away {aw.sum()} homes, middle time {np.median(t[aw]):.0f} min | towards {to.sum()}, {np.median(t[to]):.0f} min')
