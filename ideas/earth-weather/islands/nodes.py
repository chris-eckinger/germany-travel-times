# nodes.py SCRATCH OUT [WIDTH SHIFT DAY] : Germany in six-sided cells about WIDTH km across (6), moved by SHIFT km; each cell with at least 300 residents is one node, at its busiest stop
import sys,numpy as np
S,W=sys.argv[1:3];a,sh,day=(float(sys.argv[3]),float(sys.argv[4]),int(sys.argv[5])) if len(sys.argv)>3 else (6.,0.,0);m=np.load(S+'/upd/four/rep/m.npz',allow_pickle=True);
sys.path.insert(0,S+'/season');import lib;lib.D=S+'/tick/lin/';nA=247160;ll=m['ll'][:nA];cnt=m['cnt'][day][:nA];la,lo=(lib.get('tiles.bin',n+'_e7','<i4')/1e7 for n in('latitude','longitude'));pop=np.fromfile(S+'/eof/pop.bin','f4');print(len(la),len(pop),pop.sum()/1e6)
XY=lambda la,lo:np.c_[lo*111.32*np.cos(np.radians(51.2)),la*111.2]
def cell(p):
    p=p+sh;q=p[:,0]/a-p[:,1]/(a*3**.5);r=p[:,1]*2/(a*3**.5);x,z=q,r;y=-x-z;X,Y,Z=map(np.round,(x,y,z));dx,dy,dz=abs(X-x),abs(Y-y),abs(Z-z);k=(dx>dy)&(dx>dz);X=np.where(k,-Y-Z,X);Z=np.where(~k&(dz>=dy),-X-Y,Z);return (X.astype(int)+5000)*10000+Z.astype(int)+5000
ct,cs=cell(XY(la,lo)),cell(XY(ll[:,0],ll[:,1]));u,i=np.unique(ct,return_inverse=True);P=np.bincount(i,pop);best={}
for s in np.argsort(-cnt):
    if cnt[s]>0: best.setdefault(cs[s],s)
k=[j for j in range(len(u)) if P[j]>=300 and u[j] in best];no=np.array([best[u[j]] for j in k]);print('cells',len(u),'with 300 residents',(P>=300).sum(),'of them with a stop',len(k),'residents in nodes',P[k].sum()/P.sum())
no.astype('<i4').tofile(W+'/nodes');np.savez(W+'/nodes.npz',P=P[k],ll=ll[no],names=m['names'][no],tile=np.where(np.isin(ct,u[k]),np.searchsorted(u[k],ct),-1).astype('i4'),la=la.astype('f4'),lo=lo.astype('f4'),pop=pop)
