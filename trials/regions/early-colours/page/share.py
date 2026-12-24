import json,glob,sys,re,collections
r=collections.defaultdict(list)
for f in glob.glob(sys.argv[1]+'/*.json'):
    d,rate,c,_=re.match(r'.*/(\w+)-(\d+)-(\w+)-(\d+)',f).groups();j=json.load(open(f));cv=j['curve'];n=cv[-1][3];r[d,int(rate),c].append([next((a/1000 for a,b,x,_ in cv if b+x>=s*n and b+x>0),j['done']/1000) for s in (0,.05,.1,.25,.33,.5,.8)]+[j['done']/1000])
print('device Mbit/s early | first 5% 10% 25% 33% 50% 80% all: middle (least-most)')
for k in sorted(r):print(*k,'|',*[f"{sorted(x)[len(x)//2]:.1f} ({min(x):.1f}-{max(x):.1f})" for x in zip(*r[k])],sep='  ')
