# prototype only: the tiles of each region, packed; index.json
import numpy as np,sys,zlib,json,os
O=sys.argv[1]+'/';E='../europe/';off=np.fromfile(O+'offsets.i4','<i4');K=len(off)-1;part=np.fromfile(O+'part.i4','<i4');num=np.fromfile(O+'numbers.i4','<i4')
la=np.fromfile(E+'tile_latitudeE7.Int32Array','<i4');lo=np.fromfile(E+'tile_longitudeE7.Int32Array','<i4')
def leb(a):
    a=np.asarray(a,np.int64).astype(np.uint64);n=1+sum((a>>np.uint64(7*k)>0).astype(int) for k in range(1,5));e=np.cumsum(n);out=np.zeros(e[-1] if len(e) else 0,'u1');s=e-n
    for k in range(5):
        m=n>k;out[s[m]+k]=((a[m]>>np.uint64(7*k))&np.uint64(127)).astype('u1')|((n[m]>k+1).astype('u1')<<7)
    return out.tobytes()
zz=lambda a:np.where(np.asarray(a,np.int64)<0,-2*np.asarray(a,np.int64)-1,2*np.asarray(a,np.int64))
idx={'regions':[],'offsets':off.tolist()};tot=0
for r in list(range(K))+['seam']:
    a=np.fromfile(O+('tiles-%02d.i4'%r if r!='seam' else 'tiles-seam.i4'),'<i4');h=2 if r!='seam' else 4;n,m=int(a[0]),int(a[1]);t=a[h:h+n];o=a[h+n:h+2*n+1];s=a[h+2*n+1:h+2*n+1+m].astype(np.int64);w=a[h+2*n+1+m:h+2*n+1+2*m]
    A=(la[t]/100).round().astype(np.int64);B=(lo[t]/100).round().astype(np.int64)
    S=[leb(zz(np.diff(A,prepend=0))),leb(zz(np.diff(B,prepend=0))),leb(np.diff(o)),leb(zz(np.diff(s,prepend=0))),leb(w),leb(np.diff(t,prepend=0))]
    if r=='seam': q=a[h+2*n+1+2*m:].reshape(2,-1);S+=[q[0].astype('<i4').tobytes(),q[1].astype('<i4').tobytes()]
    head=np.array([n,m]+[len(x) for x in S],'<i4').tobytes();z=zlib.compress(head.ljust(48,b'\0')+b''.join(S),9);nm='tiles-%s.bin'%('seam' if r=='seam' else '%02d'%r);open(O+nm,'wb').write(z);tot+=len(z)
    if r!='seam': idx['regions'].append({'tiles':n,'box':[int(x) for x in (np.percentile(A,1),np.percentile(A,99),np.percentile(B,1),np.percentile(B,99))] if n else None,'timetable':os.path.getsize(O+'region-%02d.bin'%r),'tileBytes':len(z)})
    else: idx['seam']=n;idx['seamBytes']=len(z)
p=np.fromfile(O+'pairs.i4','<i4').reshape(-1,3);gr=np.searchsorted(off,p[:,:2],side='right')-1;idx['pairs']=gr.reshape(-1).tolist();idx['rows']=np.fromfile(E+'change_rows.i4','<i4').tolist()
open(O+'index.json','w').write(json.dumps(idx,separators=(',',':')));print('tile files MB',tot/1e6,'index',os.path.getsize(O+'index.json'))
