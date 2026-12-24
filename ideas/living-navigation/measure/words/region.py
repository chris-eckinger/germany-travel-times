"""How well does ONE map, from the main station, show a whole region? 'prep' writes goals (main stations + 24 random stops within 30 km, drawn by residents); else reads r.bin of away.c (first column: mean minutes). Run in felt/."""
import numpy as np, sys
z=np.load('../wd/st.npz'); X,Y=z['X']/1e3,z['Y']/1e3; H=np.fromfile('hx.bin','<f4').reshape(-1,2); off=np.fromfile('homes-off.bin','<i4'); Q=np.fromfile('homes-stop.bin','<i4'); S=np.fromfile('homes-sec.bin','<i4'); f=np.array([Q[off[i]+S[off[i]:off[i+1]].argmin()] for i in range(20000)])
o=np.fromfile('../nm-name_offsets.raw','<u4');tx=open('../nm-names_utf8.raw','rb').read();nm=lambda s:tx[o[s]:o[s+1]].decode()
if sys.argv[1]=='prep':
    N=[nm(i) for i in range(len(X))]; r=np.random.default_rng(6); G=[]
    for c in ('Hannover Hauptbahnhof','Leipzig Hbf','Nürnberg Hbf','Göttingen','Freiburg(Brsg) Hbf','Freiburg (Breisgau) Hauptbahnhof','Freiburg Hauptbahnhof','Kassel Hauptbahnhof','Rostock Hauptbahnhof','Regensburg Hbf','Münster(Westf)Hbf','Münster (Westf) Hauptbahnhof','Münster Hauptbahnhof','Erfurt Hbf','Bremen Hauptbahnhof','Ulm Hauptbahnhof','Saarbrücken Hbf','Dresden Hauptbahnhof','Würzburg Hbf','Osnabrück Hbf','Osnabrück, Hauptbahnhof'):
        k=[i for i,n in enumerate(N) if n==c]
        if not k: print('missing',c,[n for n in N if n.startswith(c.split()[0][:7]) and 'H' in n and 'b' in n and len(n)<28][:6]); continue
        d=np.hypot(H[:,0]-X[k[0]],H[:,1]-Y[k[0]]); near=np.flatnonzero(d<30); print(c,len(near)); G+= [k[0]]+list(f[r.choice(near,24,replace=False)])
    np.array(G,'<i4').tofile('rg.bin'); sys.exit()
G=np.fromfile('rg.bin','<i4'); A=np.fromfile('r.bin','<f4').reshape(len(G),20000,6)[:,:,0]; out=[]
rk=lambda v:np.argsort(np.argsort(v)); cor=lambda a,b:np.corrcoef(rk(a),rk(b))[0,1]
for q in range(0,len(G),25):
    d=np.hypot(H[:,0]-X[G[q]],H[:,1]-Y[G[q]]); h=np.flatnonzero(d<30); T=A[q:q+25][:,h]; T=T[(T<1e5).mean(1)>.5]; good=(T<1e5).mean(0)>.9; dd=d[h][good]; h,T=h[good],T[:,good]; T=np.where(T<1e5,T,np.nan); m=np.nanmean(T[1:],0)
    others=[cor(np.nan_to_num(T[j],nan=999),np.nanmean(np.delete(T[1:],j-1,0),0)) for j in range(1,len(T))]
    x=T[0]; e=np.isfinite(x);  a,b=np.polyfit(x[e],m[e],1); err=np.abs(a*x[e]+b-m[e]); best=np.argsort(x)[:max(5,len(x)//5)]; tb=np.argsort(m)[:len(best)]
    # single pair: via the main station? time(home,goal) against time(home,main)+time(main->goal's home)
    out.append((cor(np.nan_to_num(x,nan=999),m),np.median(others),cor(dd,m),np.median(err),np.percentile(err,90),np.isin(best,tb).mean())); print(nm(G[q]),len(h),'homes',len(T)-1,'goals','rank agreement main station %.2f | another place %.2f | straight-line distance %.2f | error half %.0f ninetieth %.0f min | best fifth shared %.2f'%out[-1])
print('middle',np.median(out,0).round(2),'worst',np.min(out,0).round(2))
