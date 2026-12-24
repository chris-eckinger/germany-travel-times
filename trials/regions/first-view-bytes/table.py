# table.py SCRATCH RATE: seconds until the last region file for the visible tiles was there, and until the view was complete; MB loaded until then
import json,re,sys,glob,os,numpy as np
src=open('need2.py').read();exec(src[:src.index('afile=')]);R=sys.argv[2]
sums={}
for n in ('frankfurt','lyon','stockholm','praha'):
    for d in ('laptop','phone'):
        row=[]
        for k in '3456':
            v=[]
            for f in sorted(glob.glob(f'{S}ea/out/v{k}-{R}-*/bytes-{n}-{d}.json')):
                q=json.load(open(f));w=q['view'];V=regs((lat>w['south'])&(lat<w['north'])&(lon>w['west'])&(lon<w['east']))
                fs=[x for x in q['files'] if x['phase']!='after' and x['end']>=q['clicked'] and x['bytes']>0]
                last=max([x['end'] for x in fs if (m:=re.search(r'regions-(\d+)-(walks-)?[0-9a-f]+\.bin',x['url'])) and int(m[1]) in V]+[q['clicked']])
                v.append(((last-q['clicked'])/1000,(q['done']-q['clicked'])/1000,sum(x['bytes'] for x in fs)/1e6))
            v=np.array(v);row.append(v);sums.setdefault(k,[]).append(v.mean(0))
        print(f"{n+' '+d:17}",' | '.join(f"last {v[:,0].mean():4.1f}  complete {v[:,1].mean():4.1f} ({v[:,1].min():.1f}-{v[:,1].max():.1f})  {v[:,2].mean():4.1f} MB" for v in row))
for k in '456':
    a,b=np.array(sums['3']),np.array(sums[k]);g=1-b/a;print('v'+k,'saved: last file, complete, MB; mean',g.mean(0).round(3),'least',g.min(0).round(2),'most',g.max(0).round(2),'seconds complete',(a-b)[:,1].mean().round(1),(a-b)[:,1].min().round(1),(a-b)[:,1].max().round(1))
