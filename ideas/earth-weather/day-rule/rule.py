import sys,numpy as np
S=sys.argv[1];G=S+'/upd/four/rep'
sets=(('Germany weekday',G,'../felt/out','dt_weekday',4),('Germany Saturday',G,'sat','dt_saturday',4),('Germany Sunday',G,'desun_a','desun_d',7),('France weekday',S+'/upd/c/france','fr_a','fr_d',2),('Sweden weekday',S+'/upd/c/sweden','se_a','se_d',2))
def q(x,w,p): i=np.argsort(x);c=np.cumsum(w[i]);return x[i][np.searchsorted(c,np.array(p)*c[-1])]
k=None
for nm,R,a,b,ci in sets:
    m=np.load(R+'/m.npz');nA=int(m['nA']);N=int(open(R+'/N').read());c=m['cnt'][ci][nA:]
    def rd(n,t,j=1):
        X=np.empty((60,N-nA,j),t)
        for p in range(4): X[p::4]=np.fromfile(f'{n}_{p}',t).reshape(-1,N,j)[:,nA:]
        return X[...,0]
    T,d=rd(a,'f4',5)/60,rd(b,'<i4')/3600;W=np.broadcast_to(np.sqrt(c),T.shape);z=(T>0)&(T<5)&(c>=(10 if 'Ger' in nm else 6))&(d>-20);t,h,w=T[z],d[z],W[z]
    r=h-(14-2*t)
    if k is None: k=float(q(r,w,[.5])[0]);print('rule: hours there = 14 - 2 x average time +',round(k,2),'(fitted on the first row only)')
    e=(r-k)*60;ae=np.abs(e);said=np.round(14-2*t+k)
    g=lambda y:round(float((w*y).sum()/w.sum()),3)
    print(nm,'| middle error min',round(float(q(e,w,[.5])[0])),'half within',round(float(q(ae,w,[.5])[0])),'nine in ten within',round(float(q(ae,w,[.9])[0])),'| whole hour right or one beside',g(np.abs(said-h)<=1.5),'| said >=4 but is under 3',g((said>=4)&(h<3)))
