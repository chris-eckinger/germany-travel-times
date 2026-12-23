# forced remote places inside the 8; writes the plan for the browser
import sys,json,time,zlib;from eulib import *
reg=json.load(open(os.environ['TRIAL']+'/regions.json'));part=np.frombuffer(zlib.decompress(open(os.environ['TRIAL']+'/'+reg['partOfStation'],'rb').read()),'u1')
buf=open(S+'all/tiles.bin','rb').read();of=np.frombuffer(buf,'<i4',4395814,35166776);st=np.frombuffer(buf,'<i4',26263879,52750032);sc=np.frombuffer(buf,'<u2',26263879,157805552)
assert st.max()<len(part);print('stations',len(part),st.max()+1,'regions',len(reg['regions']))
acc=lambda t:{'stations':st[of[t]:of[t+1]].tolist(),'seconds':sc[of[t]:of[t+1]].tolist()}
def fitf(Z,q,k,rng,forced,lam=32):
    n=len(q);v=np.ones(n)/n;Y=Z@v;R=np.eye(k)*(lam*k)**2
    def one(c):
        a=np.linalg.norm(q[:,None]-q[c][None],axis=2).argmin(1);w0=np.bincount(a,v,k);A=Z[:,c];K=np.linalg.solve(A.T@A+R,A.T);w=w0+K@(Y-A@w0);e=(Y-A@w)/(1-np.einsum('ij,ji->i',A,K));return np.sqrt((e**2).mean()),w
    c=np.r_[forced,[i for i in medoids(q,k,rng) if i not in forced]][:k].astype(int);b=one(c)
    for _ in range(3):
        for i in range(len(forced),k):
            for o in range(n):
                if o in c:continue
                d=c.copy();d[i]=o;x=one(d)
                if x[0]<b[0]:b=x;c=d
    return c,b[1]
plan={};sub=np.arange(0,len(la),41);ns=np.diff(of)
for d in 'ft':
  b,g=load(d,sub);q=xy[sub];val=b@W3;mb=b.max(2)
  for n,I in {'49':np.arange(49),'25':np.arange(0,49,2)}.items():
    brown=g[I].any(0)
    for v in VIEWS:
        inv=np.where(within(v,la[sub],lo[sub]))[0];cand=inv[ns[sub][inv]>=4];res={0:[],2:[]};tm=[]
        if v=='all':cand=cand[(la[sub][cand]<57.8)&(la[sub][cand]>47)&(lo[sub][cand]>2)&(lo[sub][cand]<19)&~((la[sub][cand]>55.2)&(lo[sub][cand]>12.7))]   # the countries joined with each other
        for seed in range(8):
            rng=np.random.default_rng(seed);c=cand[spread(q[cand],16,rng)];useful=c[~g[I][:,c].all(0)][:8];clean=useful[~g[I][:,useful].any(0)]
            Z=b[I][:,clean].transpose(1,2,0).reshape(-1,len(I)).astype(float);late=g[I][:,useful].sum(1)*1e5+mb[I][:,useful].mean(1)
            for F in res:
                t0=time.time();ch,w=fitf(Z,xy[L[I]],8,rng,np.argsort(-late)[:F]);tm.append(time.time()-t0);es=w.astype('f4')@val[I][ch][:,inv];ex=val[I][:,inv].mean(0);seen=g[I][ch][:,inv].any(0);good=~brown[inv]&~seen
                res[F].append((100*(step(es)==step(ex))[good].mean(),np.abs(es-ex)[good].mean(),100*(brown[inv]&~seen).mean()))
                if seed==0 and F==2:
                    parts=lambda ts:sorted(set(part[np.concatenate([st[of[t]:of[t+1]] for t in ts])].tolist()))
                    full=np.where(within(v))[0]
                    if v=='all':full=sub
                    vr=parts(full);plan[f'{d} {n} {v}']={'direction':'from' if d=='f' else 'to','places':[acc(L[i]) for i in I],'controls':[acc(sub[x]) for x in useful],'chosen':ch.tolist(),'viewRegions':vr,'placeRegions':parts(L[I]),'tiles':len(full)}
        print(d,n,v,'regions in view',len(vr),'places in',len(plan[f'{d} {n} {v}']['placeRegions']),'|',' | '.join('%d forced: %.1f%% (worst %.1f) mean %.1f missed %.2f (max %.2f)'%(F,np.mean([y[0] for y in x]),min(y[0] for y in x),np.mean([y[1] for y in x]),np.mean([y[2] for y in x]),max(y[2] for y in x)) for F,x in res.items()),'fit %.2f s'%np.mean(tm),flush=True)
json.dump(plan,open('plan.json','w'))
