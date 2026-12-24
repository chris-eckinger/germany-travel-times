"""pack_early.py FOLDER INDEX regions.json DATA OUT N: writes early.json and one file per file of large tiles and direction; tiles in Slovenia go into files of their own."""
import numpy as np,json,sys,zlib,hashlib,os
O,I,G,D,W,N=sys.argv[1:7];O+='/';ix=json.load(open(I))['regions'];rj=json.load(open(G));region=np.load(O+'large_region.npy');land=np.load(O+'large_land.npy');slo=[p['key'] for p in json.load(open(D+'/meta.json'))['parts']].index('slovenia')
E=[0,2,3,4,5,6,8,10,12,15,18,22,27,33,40,50,60,75,90,120,150,200,254];H=np.arange(24);share=np.where((H>=6)&(H<10),.5,0)+np.where((H>=10)&(H<16),1/6,0)+np.where((H>=16)&(H<20),.5,0);share=share/share.sum()
begin=np.searchsorted(region,np.arange(len(ix)+1));groups={}
for r,x in enumerate(ix):
    if x.get('a'):groups.setdefault(os.path.basename(x['a']).split('.')[0],[]).append(r)
os.makedirs(W+'/data',exist_ok=True);files={'from':{},'to':{}};size={'from':0,'to':0}
for way in ('from','to'):
    z=np.load(O+f'learnt-{way}-{N}.npz');err=z['error'];lv=np.array(E)[np.minimum(np.searchsorted(E,err),len(E)-1)];lv=np.where(err>200,255,lv);mi=np.clip(z['minutes'],-1000,2000);sure=lv<255
    for g,rs in groups.items():
        for kind,m in (('',land!=slo),('-slovenia',land==slo)):
            idx=np.concatenate([np.arange(begin[r],begin[r+1]) for r in rs]);use=sure[idx]&m[idx]
            if not use.any():continue
            if kind:rs2=[r for r in rs if use[np.isin(region[idx],r)].any()]
            else:rs2=rs
            idx=np.concatenate([np.arange(begin[r],begin[r+1]) for r in rs2]);use=sure[idx]&m[idx];n=len(idx);u,w=np.unique(z['who'][idx][use],return_inverse=True);a=np.zeros(n,int);a[use]=w;last=np.maximum.accumulate(np.where(use,np.arange(n),0));a=a[last]*1
            q=mi[idx][last]+1024;e=np.where(use,lv[idx],255);places=[];at=0
            for r in rs2:places+=[r,at];at+=begin[r+1]-begin[r]
            assert len(u)<65536
            raw=np.r_[n,len(u),len(rs2),1080,places,u].astype('<i4').tobytes()+b''.join(c.astype('u1').tobytes() for c in (a&255,a>>8,q&255,q>>8,e,z['part'][idx]))
            b=zlib.compress(raw,9);name=f"data/early-{way}-{g[2:]}{kind}-{hashlib.sha256(b).hexdigest()[:10]}.bin";open(W+'/'+name,'wb').write(b);files[way].setdefault(g,[]).append(name);size[way]+=len(b)
json.dump({'mark':rj['mark'],'stationCount':38955,'kind':'weekday','ticket':'all','shares':[round(float(x),9) for x in share],'files':files},open(W+'/early.json','w'),separators=(',',':'))
print('bytes',size,'per large tile',{k:round(v/len(region),2) for k,v in size.items()},'tiles sure at all',sure.mean().round(3),'largest file',max(os.path.getsize(W+'/'+f) for v in files.values() for l in v.values() for f in l))
