# Draws homes and workplaces by residents for workplaces.c and next_job.py: python3 draw_jobs.py <folder of prepare.py> <engine inputs> <target folder>
import numpy as np,sys
P,I,O=sys.argv[1:4]; r=np.random.default_rng(11); pop=np.fromfile(P+'/residents.u32',np.uint32).astype(float); la,lo=np.load(P+'/lat.npy'),np.load(P+'/lon.npy')
b=np.fromfile(I+'/tiles.bin',np.uint8); n=int(b[12:16].view(np.uint32)[0]); d={}
for k in range(n):
    e=b[64+40*k:104+40*k]; d[bytes(e[:24]).rstrip(b'\0').decode()]=np.frombuffer(b[int(e[32:36].view(np.uint32)[0]):].tobytes()[:4*int(e[28:32].view(np.uint32)[0])],np.int32) if bytes(e[:24]).startswith(b'la') or bytes(e[:24]).startswith(b'lo') else None
A,B=d['latitude_e7'],d['longitude_e7']; key={(x,y):i for i,(x,y) in enumerate(zip(A.tolist(),B.tolist()))}
idx=np.array([key.get((x,y),-1) for x,y in zip(np.round(la*1e7).astype(int).tolist(),np.round(lo*1e7).astype(int).tolist())]); print('unmatched',(idx<0).sum())
ok=np.where(idx>=0,pop,0); h=np.sort(r.choice(len(pop),60000,False,p=ok/ok.sum())); j=np.sort(r.choice(len(pop),1200,False,p=ok/ok.sum()))
for name,c in (('homes',h),('jobs',j)): idx[c].astype(np.int32).tofile(f'{O}/{name}.i32'); np.save(f'{O}/{name}.npy',np.c_[la[c],lo[c],pop[c]])
