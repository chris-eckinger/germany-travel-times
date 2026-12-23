import numpy as np,json,os
W=os.environ['WORK']+'/ad/';B=open(W+'npm/package/cities.pbf','rb').read();i=0
def vi():
    global i
    r=s=0
    while 1:
        b=B[i];i+=1;r|=(b&127)<<s;s+=7
        if b<128:return r
sv=lambda n:(n>>1)^-(n&1)
o=[];la=lo=0
while i<len(B):
    end=vi();end+=i;c={}
    while i<end:
        k=vi();f,t=k>>3,k&7
        if t==0:v=vi()
        else:n=vi();v=B[i:i+n].decode('utf8','replace');i+=n
        if f==10:lo+=sv(v)
        elif f==11:la+=sv(v)
        else:c[f]=v
    o.append((c.get(9,0),c.get(2),c.get(3),c.get(7),la/1e5,lo/1e5))
EU=set('DE BE CZ DK EE FI FR GB IE LV LT LU NL NO SK SI IT ES SE CH AT PL'.split());print(len(o))
o=sorted([x for x in o if x[2] in EU and x[0]>=100000 and x[3]!='PPLX'],reverse=True);q=np.fromfile(W+'../eu/q.bin').reshape(-1,2);k=[]
for x in o:
    d=np.hypot((q[:,0]-x[4])*111.2,(q[:,1]-x[5])*111.32*np.cos(np.radians(x[4])))
    if (d<6).sum()==0:continue
    if any(np.hypot((y[4]-x[4])*111.2,(y[5]-x[5])*111.32*np.cos(np.radians(x[4])))<8 for y in k):continue
    k.append(x)
from collections import Counter
print(len(o),len(k),Counter(x[2] for x in k),[x[1] for x in k][:60]);print([x[1] for x in k if x[2]=='GB'])
np.array([x[4:] for x in k]).tofile(W+'cities.bin');json.dump(k,open(W+'cities.json','w'))
