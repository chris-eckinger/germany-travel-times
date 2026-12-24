# prep.py WORK : regions of the stops, the places, and two days of rides in one file. Then, for each part 0 to 3:
#   obs STATIONS two.con walks orig ob PART 4 247160 reg.bin    (orig2 -> oc, sun.con -> os likewise)
import sys,json,zlib,numpy as np
S=sys.argv[1];P=S+'/tick/site/docs/page/';R=S+'/upd/four/rep/';nA=247160
j=json.load(open(P+'regions.json'));raw=zlib.decompress(open(P+j['partOfStation'],'rb').read());r=np.frombuffer(raw,'u1')[:nA];np.save('reg.npy',r)
N=int(open(R+'N').read());f=np.full(N,255,'u1');f[:nA]=r;f.tofile('reg.bin')
w=np.sqrt(np.load(R+'m.npz')['cnt'][0][:nA].astype(float));a=np.random.default_rng(11).choice(nA,240,replace=False,p=w/w.sum());a.astype('<i4').tofile('orig');w[a]=0
np.random.default_rng(12).choice(nA,660,replace=False,p=w/w.sum()).astype('<i4').tofile('orig2')
def two(before,day,after,out):
    y,c,n=[np.fromfile(R+f'live_{k}.con','<i4').reshape(-1,6) for k in(before,day,after)];T=c[:,0].max()+1;U=T+y[:,0].max()+1
    p=y[y[:,3]>=108000];p[:,3:5]-=86400;p[:,0]+=T;n=n[n[:,3]<86400];n[:,3:5]+=86400;n[:,0]+=U
    a=np.concatenate([c,p,n]);a=a[(a[:,3]>=21600)&(a[:,3]<158400)];_,t=np.unique(a[:,0],return_inverse=True);a[:,0]=t;a[np.argsort(a[:,3],kind='stable')].astype('<i4').tofile(out)
two('weekday','weekday','weekday','two.con');two('saturday','sunday','weekday','sun.con')
