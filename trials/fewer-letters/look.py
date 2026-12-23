"""look.py <output of fewer_letters.mjs>: letters until the wanted station is first, among the first two, among the seven."""
import json,sys,numpy as np
o=json.load(open(sys.argv[1]))
for kind in ('home','trip'):
    rows=[r for r in o['rows'] if r['kind']==kind];print(kind,len(rows),'wishes, middle name length',np.median([r['length'] for r in rows]))
    for w in o['ways']:
        t=[]
        for k in (1,2,7):
            n=np.array([next((i+1 for i,x in enumerate(r['rank'][w]) if 0<(x or 0)<=k),min(r['length'],14)+1) for r in rows]);t.append(f'first {k}: mean {n.mean():4.1f}, middle {np.median(n):2.0f}, 9 in 10 by {np.quantile(n,.9):3.0f}')
        s=[np.mean([0<((r['rank'][w]+[r['rank'][w][-1]]*9)[l-1] or 0)<=7 for r in rows]) for l in (2,3,4,5)]
        print(f'  {w:13s}',' | '.join(t),'| in the list after 2, 3, 4, 5 letters:',' '.join(f'{x:.0%}' for x in s))
