import zlib,json,subprocess,sys,numpy as np,os,concurrent.futures as cf
T=sys.argv[1]+'/';W=sys.argv[2]+'/';j=json.load(open(T+'regions.json'));names='CHANGE FOOT_N FOOT_TO FOOT_SEC PAIRS EDGE_N EDGE_TO EDGE_RIDE LEN FIRST MODE NPROF NTRIPS RANK FLAGS RIDE DWELL START PROF MASK GLOBAL'.split()
def one(r):
    f=j['regions'][r]['file'];raw=open(T+f,'rb').read();d=zlib.decompress(raw);p=f'{W}{r}.raw';open(p,'wb').write(d);h=np.frombuffer(d[:4*48],'<i4');res={'published':len(raw)}
    off=list(h[21:42])+[len(d)];res['sections']=[len(zlib.compress(d[off[k]:off[k+1]],9)) for k in range(21)]
    for m in range(8):
        q=f'{W}{r}.{m}';out=list(map(int,subprocess.check_output([W+'split',p,q,str(m)]).split()));b=open(q,'rb').read()
        if m==0:res['same']=b==d
        res[m]=len(zlib.compress(b,9));res[f'trips{m}']=out[0];res['alltrips']=out[1];os.remove(q)
    os.remove(p);return r,res
with cf.ThreadPoolExecutor(4) as x:R=dict(x.map(one,range(len(j['regions']))))
json.dump(R,open(W+'sizes.json','w'))
t=lambda k:sum(R[r][k] for r in R)/1e6
print('same after writing again',all(R[r]['same'] for r in R));print('published %.1f MB'%t('published'),'again %.1f'%t(0));print({m:round(t(m),2) for m in range(8)});print('rides %',{m:round(100*t(f'trips{m}')/t('alltrips')) for m in range(8)})
s=np.sum([R[r]['sections'] for r in R],0)/1e6;print({n:round(float(v),2) for n,v in zip(names,s)})
