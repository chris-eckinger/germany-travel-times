import json,sys,math,random
random.seed(3)
def km(a,b): return 111.2*math.hypot(a[0]-b[0],(a[1]-b[1])*math.cos(math.radians(a[0])))
H=dict(Frankfurt=(50.107,8.663),Goettingen=(51.534,9.932),Hamburg=(53.553,10.006),Bamberg=(49.90,10.89),Passau=(48.574,13.46),Freiburg=(47.99,7.85))
for n,h in H.items():
    rows=json.loads([l for l in open(f'su_{n}.txt') if l.startswith('[')][0]); 
    rows=[(r['value'],r['rank'],r['name'],(r['latitude'],r['longitude'])) for r in rows if r['value']<600]
    print(n,len(rows),'towns')
    for most in (5.5,6.5,7.5):
        known=[r for r in rows if (r[1] or 99)<=most and km(h,r[3])>5]; out=[]
        for lo,hi in ((20,40),(40,60),(60,90),(90,120),(120,180),(180,300)):
            ts=[random.uniform(lo,hi) for _ in range(500)]; out.append(sum(any(abs(r[0]-t)<=max(3,.05*t) for r in known) for t in ts)/5)
        print('  rank up to zoom',most,len(known),'towns; fits 20-40,40-60,60-90,90-120,120-180,180-300 min:',[round(x) for x in out])
    print('  e.g.',[(round(r[0]),r[2]) for r in sorted(rows) if (r[1] or 99)<=7.5][:16])
