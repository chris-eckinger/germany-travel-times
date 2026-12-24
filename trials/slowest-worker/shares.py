import json,itertools,statistics as st
R=json.load(open('index.json'))['regions']
def corr(a,b):
    ma,mb=st.mean(a),st.mean(b); return sum((x-ma)*(y-mb) for x,y in zip(a,b))/(sum((x-ma)**2 for x in a)*sum((y-mb)**2 for y in b))**.5
for kind,W in(("laptop",3),("phone",2)):
    runs=[json.loads(l) for l in open(f'spans-{kind}.jsonl')]
    need=lambda r:sum(R[n]['stations'] for n in R[r]['needs'])
    M={'tiles':lambda s:s['tiles'],'own stations':lambda s:R[s['region']]['stations'],'stations needed':lambda s:need(s['region'])}
    al=[s for r in runs for s in r['spans']]; ms=[s['to']-s['from'] for s in al]
    print(kind,len(al),'median ms',round(st.median(ms)),'most',round(max(ms)),{k:round(corr([f(s) for s in al],ms),2) for k,f in M.items()})
    import numpy as np
    X=np.array([[1,s['tiles'],R[s['region']]['stations'],need(s['region'])] for s in al],float); w,*_=np.linalg.lstsq(X,np.array(ms),rcond=None); print('  fit ms = ',w, 'corr',round(corr(list(X@w),ms),2))
    M['fit']=lambda s:max(1,float(np.dot(w,[1,s['tiles'],R[s['region']]['stations'],need(s['region'])]))); M['known cost']=lambda s:s['to']-s['from']
    for k,f in M.items():
        out=[]
        for r in runs:
            sp=sorted(r['spans'],key=lambda s:s['from']); load=[0]*W; real=[0]*W
            for s in sp:
                b=load.index(min(load)); load[b]+=f(s); real[b]+=s['to']-s['from']
            out.append(max(real)/(sum(real)/W))
        print('  shared by',k,': longest/mean',round(st.mean(out),2),'worst',round(max(out),2))
    act=[]
    for r in runs:
        b={}
        for s in r['spans']: b[s['w']]=b.get(s['w'],0)+s['to']-s['from']
        act.append(max(b.values())/(sum(b.values())/W))
    print('  as it is now',round(st.mean(act),2),'worst',round(max(act),2))
