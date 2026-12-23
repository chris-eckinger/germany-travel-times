import numpy as np,pandas as pd,re
co=pd.read_pickle('co.pkl');cnt=np.load('cnt.npy').astype(int);S,s1,s2=np.load('S.npy')
z=pd.concat([pd.read_csv(f+'/stops.txt',usecols=['stop_id','stop_name'],dtype=str,encoding='utf-8-sig') for f in 'AB']);sw=set(z.stop_name[z.stop_id.str.match(r'^(Parent)?(85\d{5}|ch:1:sloid)') & ~z.stop_id.str.match(r'^(Parent)?(8[0-46-9]|1[14]\d{5})')]);k=np.array([n in sw for n in co.index]);g=np.isfinite(S)&k;w=cnt.mean(0)
print('Swiss places',g.sum())
for t in(3,5,10): print(t,'min: better',(S[g]<=-t).mean().round(3),'worse',(S[g]>=t).mean().round(3))
b=np.where(g&(w>80))[0]
for n,o in(('better',np.argsort(S[b])),('worse',np.argsort(-S[b]))): print(n);[print('  ',co.index[i],round(s1[i],1),round(s2[i],1),'calls',cnt[:,i].tolist()) for i in b[o][:14]]
# how many of the changed places also have clearly other numbers of calls?
c=g&(abs(S)>=5);r=(cnt[2:].sum(0)+1)/(cnt[:2].sum(0)+1);print('changed places: calls within 10% of before',((r[c]>.9)&(r[c]<1.1)).mean().round(2),'half or less',(r[c]<.55).mean().round(2),'1.8 times or more',(r[c]>1.8).mean().round(2))
