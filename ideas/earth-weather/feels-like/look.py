import sys,numpy as np
R=sys.argv[1];m=np.load(R+'/m.npz');nA=int(m['nA']);N=int(open(R+'/N').read());c=m['cnt'][4][nA:];nm=m['names'][nA:];ll=m['ll'][nA:];org=np.fromfile(R+'/orig','<i4')
X=np.empty((60,N-nA,5),'f4')
for p in range(4): X[p::4]=np.fromfile(f'out_{p}','<f4').reshape(-1,N,5)[:,nA:]
np.save('X.npy',X);ok=(X[...,0]>=0)&(X[...,0]<=600)&(c>=10);w=np.sqrt(c)
B=[15,30,40,50,60,90,120,180,240,300,360,480,720]
T=X[...,0];print('mean over stops reached: total,first wait,wait,walk,changes',[round(float((X[...,j]*ok*w).sum()/(ok*w).sum()),1) for j in range(5)])
def wq(v,w,q): o=np.argsort(v);k=np.cumsum(w[o]);return [float(v[o][np.searchsorted(k,z*k[-1])]) for z in q]
WW=np.broadcast_to(w,T.shape)
for a,p0,pc in((1.75,1,5),(1.5,1,5),(1.75,1.75,5),(1.75,1,0),(1.75,1,10)):
    F=T+(a-1)*(X[...,2]+X[...,3])+(p0-1)*X[...,1]+pc*X[...,4];f=np.median((F/np.maximum(T,1))[ok&(T>30)]);G=F/f
    s=[];
    for lo in(45,85,115,175,235,355): z=ok&(abs(T-lo-5)<5);s.append([round(q) for q in wq(F[z],WW[z],(.1,.5,.9))])
    ch=(np.digitize(T,B)!=np.digitize(G,B));u=ok&(T>30);print(f'weight {a}, first wait {p0}, change +{pc}: factor {f:.2f}, other colour after scaling {(ch*WW)[u].sum()/WW[u].sum():.2f}; two steps or more {((abs(np.digitize(T,B)-np.digitize(G,B))>1)*WW)[u].sum()/WW[u].sum():.3f}; same real 50/90/120/180/240/360 min feels like (10/50/90%)',s)
np.savez('F.npz',ok=ok,w=w)
