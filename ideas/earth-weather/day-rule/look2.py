import sys,numpy as np
S=sys.argv[1]
for nm,R,o,ci in(('Germany Sunday',S+'/upd/four/rep','desun',7),('France',S+'/upd/c/france','fr',2),('Sweden',S+'/upd/c/sweden','se',2)):
    m=np.load(R+'/m.npz');nA=int(m['nA']);N=int(open(R+'/N').read());c=m['cnt'][ci][nA:];org=np.fromfile(R+'/orig','<i4')
    def rd(n,t,k=1):
        X=np.empty((60,N-nA,k),t)
        for p in range(4): X[p::4]=np.fromfile(f'{n}_{p}',t).reshape(-1,N,k)[:,nA:]
        return X[...,0]
    T,d,v=rd(o+'_a','f4',5),rd(o+'_d','<i4')/3600,rd(o+'_e','<i4')/3600;W=np.broadcast_to(np.sqrt(c),T.shape);ok=(T>0)&(c>=6);print('==',nm,'pairs',int(ok.sum()))
    for a,b in((0,60),(60,90),(90,120),(120,180),(180,240),(240,300),(300,360),(360,480)):
        z=ok&(T>=a)&(T<b);ww=W[z];s=ww.sum()
        if s==0: continue
        g=lambda y:round(float((ww*y).sum()/s),2);i=np.argsort(d[z]);print(f'{a}-{b}',int(z.sum()),'hours there',[round(float(d[z][i][np.searchsorted(np.cumsum(ww[i]),p*s)]),1) for p in(.1,.5,.9)],'>=4',g(d[z]>=4),'>=6',g(d[z]>=6),'| evening >=2 h',g(v[z]>=2))
