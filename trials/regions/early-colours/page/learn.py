"""learn.py FOLDER DATA NPLACES(per country): one table station and minutes for every large tile, from all places with an exact time.
Reads all.places, v.0-3 (exact, [to,from][tile]) and ti.0-1 (table stations, [to,from][station][14 hours]). Writes learnt-<to|from>-N.npz"""
import numpy as np,sys,os,time,warnings
from multiprocessing import Pool
warnings.simplefilter('ignore')
O,D,N=sys.argv[1]+'/',sys.argv[2]+'/',int(sys.argv[3]);H=np.arange(6,20);hw=np.where((H<10)|(H>15),.5,1/6).astype('f4');hw/=hw.sum()
large=np.load(O+'large.npy');J=len(large);la=np.fromfile(D+'tile_latitudeE7.Int32Array','i4')/1e7;ln=np.fromfile(D+'tile_longitudeE7.Int32Array','i4')/1e7;to=np.memmap(D+'tile_accessOffsets.Uint32Array','u4','r');ts=np.memmap(D+'tile_accessStations.Int32Array','i4','r');rg=np.fromfile(D+'part_b.i4','i4')
pl=np.fromfile(O+'all.places','i4')[1:];S=38955;PR=int(os.environ.get('PR','3'));v=[np.memmap(O+f'v.{i}','u2','r') for i in range(4)];t=[np.memmap(O+f'ti.{i}','u2','r') for i in range(2)]
rows=[len(x)//(2*J) for x in v];learn=np.r_[np.arange(528),528+360+np.arange(528)];n=np.arange(1056);k=learn[(n//22)<N];k=np.array([p for p in k if p//4<rows[p%4]]);print('places',len(k),'of',N*22,flush=True)
V=lambda p,w,s:v[p%4][(p//4*2+w)*J:][s];part=np.zeros(J,'i4');has=(to[large+1]>to[large]);part[has]=rg[ts[to[large[has]]]];part[~has]=255
homes=[np.unique(rg[ts[to[p]:to[p+1]]]) for p in pl];X=np.c_[np.cos(np.radians(la[large]))*ln[large]*111.2,la[large]*111.2]
sla,sln=(np.fromfile(D+n,'f8')[np.load(O+'table.npy')]/1e7 for n in ('lat.f8','lon.f8'))      # the stations of the table
def middle(x,share=.5):                                    # the value that this share of the numbers in a column stays under; nan: no number
    n=np.isfinite(x).sum(0);y=np.sort(np.where(np.isfinite(x),x,np.inf),0);at=np.maximum(n-1,0)*share;lo=at.astype(int);hi=np.minimum(lo+1,np.maximum(n-1,0));g=lambda q:np.take_along_axis(y,q[None],0)[0];r=at-lo;u,v=g(lo),g(hi)
    with np.errstate(invalid='ignore'):return np.where(n>0,np.where(r>0,u*(1-r)+v*r,u),np.nan),n
def job(a):
    way,b0,b1=a;f=np.stack([V(p,way,slice(b0,b1)) for p in k]).astype('f4')/10;pt=part[b0:b1];ok=(f<1200)&~np.stack([np.isin(pt,homes[p]) for p in k])
    y,x=la[large[b0:b1]],ln[large[b0:b1]];g=2.;w=g/np.cos(np.radians(y.mean()));C=np.nonzero(good[way]&(sla>y.min()-g)&(sla<y.max()+g)&(sln>x.min()-w)&(sln<x.max()+w))[0]
    if len(C)<12:C=np.nonzero(good[way])[0]
    a1=A[way][:,C];w=ok.astype('f4');g=f*w;c=np.maximum(w.sum(0),1);dd=(g.sum(0)[:,None]-w.T@a1)/c[:,None];var=((g*f).sum(0)[:,None]-2*(g.T@a1)+w.T@(a1*a1))/c[:,None]-dd*dd
    top=np.argpartition(var,11,1)[:,:12] if len(C)>12 else np.tile(np.arange(len(C)),(b1-b0,1));x=np.take_along_axis(dd,top,1);fb=np.where(ok,f,np.nan)[:,:,None];h=R[way][:,C[top]]
    for _ in range(2):y=np.clip(h+x[None,:,:,None],0,1440)@hw;x=x+np.nan_to_num(middle(fb-y)[0])
    x=np.round(x);res=np.abs(fb-np.clip(h+x[None,:,:,None],0,1440)@hw);u=np.nanmean(res,0);u=np.where(np.isnan(u),1e6,u);j=u.argmin(1);i=np.arange(len(j));q,n=middle(res[:,i,j],.9);q=np.where((n<12)|np.isnan(q),9999,q);return C[top[i,j]],x[i,j],q
R={};A={};SQ={};good={}
def ready(w):
    for x in (R,A,SQ,good):x.clear()
    R[w]=np.empty((len(k),S,14),'f4')
    for i,p in enumerate(k):R[w][i]=np.minimum(np.asarray(t[p%2][(p//2*2+w)*S*14:][:S*14]).reshape(S,14),1440)      # whole minutes
    A[w]=R[w]@hw;good[w]=(A[w]<1439).mean(0)>.1;print('stations allowed',good[w].sum(),flush=True)
if __name__=='__main__':
    print('get ready',flush=True)
    b=time.time()
    for w in (1,0):
        ready(w)
        with Pool(PR) as P:r=P.map(job,[(w,a,min(J,a+500)) for a in range(0,J,500)],chunksize=4) if not os.environ.get('SOME') else [job((w,a,a+1000)) for a in range(20000,834000,90000)]
        if os.environ.get('SOME'):print(w,[(round(float((q[2]<9999).mean()),2),float(np.median(q[2]))) for q in r]);continue
        np.savez(O+f"learnt-{('to','from')[w]}-{N}.npz",who=np.concatenate([x[0] for x in r]).astype('i4'),minutes=np.concatenate([x[1] for x in r]).astype('i4'),error=np.concatenate([x[2] for x in r]).astype('f4'),part=part);print(w,round(time.time()-b),'s',flush=True)
