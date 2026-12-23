"""Published Czech change times against our stations: names matched without spaces, dots and case; stations with trains only."""
import sys,os,re,json,unicodedata,collections,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import gaps
W=os.environ['WORK']+'/';d=json.load(open(W+'ct/marks.json'));L='\uf04c'
key=lambda n:re.sub('hlavnínádraží','hln',re.sub('nvlt$','nadvltavou',re.sub(r'[\s.,–-]','',n.lower())))
pub=collections.defaultdict(collections.Counter)
for name,tails in d.items():
    for t in tails:
        m=re.search(L+r'(\d{1,2})(?:/(\d{1,2}))?(?!\d)',t)
        if m:
            n=re.split(r'\s+\d{3}\b|\s*[\uf000-\uf0ff]',t)[0].strip();pub[key(n)][(int(m[1]),int(m[2] or m[1]))]+=1
print(len(pub),'stations with a mark; with more than one value:',sum(len(v)>1 for v in pub.values()))
print('near platform',sorted(collections.Counter(v.most_common(1)[0][0][0] for v in pub.values()).items()));print('far platform',sorted(collections.Counter(v.most_common(1)[0][0][1] for v in pub.values()).items()))
R,v,row,s=gaps.cases('czechia');o=s['name_offsets'];u=s['names_utf8'].tobytes();names=[u[o[i]:o[i+1]].decode() for i in range(len(o)-1)]
near=np.full(len(names),-1);far=near.copy();hit=set()
for i in np.flatnonzero(s['train_station']):
    k=key(names[i])
    if k in pub: near[i],far[i]=pub[k].most_common(1)[0][0];hit.add(k)
print('matched',len(hit),'of',len(pub),'; not matched:',[k for k in pub if k not in hit][:25])
S=R[:,0];g=R[:,1]/60;h=R[:,2]/60
print('cases at stations with a mark',(far[S]>=0).mean())
for i in np.unique(far[far>=0]):
    q=far[S]==i
    if q.sum()<800: continue
    e=np.array([np.sum(np.clip(h[q]-k,0,1)/h[q]) for k in range(12)]);n=np.array([np.sum((g[q]>=k)&(g[q]<k+1)) for k in range(12)]);print('far',i,len(np.unique(S[q])),q.sum(),' '.join(f'{x:4.2f}' for x in n/e))
m=v//60;w=far>=0
print('ours minus far platform:',sorted(collections.Counter((m-far)[w].tolist()).items()))
for n in ['Praha hl.n.','Brno hl.n.','Beroun','Praha-Smíchov','Zadní Třebaň','Smržovka','Moravské Bránice','Přerov','Pardubice hl.n.','Kolín','Plzeň hl.n.','Olomouc hl.n.','Česká Třebová','Břeclav','Bohumín','Tišnov']:
    k=key(n);print(n,dict(pub.get(k,{})),[int(m[i]) for i in np.flatnonzero(s['train_station']) if key(names[i])==k])
w=far[S]>=0;lost=w&(g<m[S])&(g>=far[S]);print('changes a day that the railway allows and we do not:',lost.sum(),'of',(w&(g>=far[S])).sum(),'; allowed by us and not by the railway',(w&(g>=m[S])&(g<near[S])).sum())
np.savez(W+'ct/official.npz',near=near,far=far)
