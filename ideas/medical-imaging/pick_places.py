# python3 pick_places.py W: the tile with the most residents of every country (reference) and 8 random test places in five countries; writes picked.json and jobs (WAY TILE for every_tile)
import numpy as np, json, struct, sys
S=sys.argv[1]+'/'; b=open(S+'ids.bin','rb').read(); 
def st(n):
    for e in range(struct.unpack_from('<I',b,12)[0]):
        at=64+40*e
        if b[at:at+24].rstrip(b'\0').decode()==n: c,o=struct.unpack_from('<II',b,at+28); return np.frombuffer(b,'<i4',c,o)
w=st('population'); R=json.load(open(S+'ranges.json')); rng=np.random.default_rng(5)
ref=[a+int(w[a:z].argmax()) for a,z in R.values()]
test={}
for c in ('germany','france','sweden','great-britain','spain'):
    a,z=R[c]; p=np.maximum(w[a:z],0).astype(float); t=a+rng.choice(z-a,8,replace=False,p=p/p.sum()); test[c]=[int(x) for x in t]
json.dump({'ref':ref,'test':test},open(S+'picked.json','w')); jobs=[f'{way} {t}' for way in ('1','0') for t in ref+sum(test.values(),[])]+[f'1,3 {t}' for c in ('germany','france','great-britain') for t in test[c]]
open(S+'jobs','w').write('\n'.join(jobs)+'\n'); print(len(jobs), test, 'residents given for', [(c,int((w[a:z]>0).sum())) for c,(a,z) in R.items()][:3])
