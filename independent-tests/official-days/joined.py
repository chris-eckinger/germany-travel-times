# Usage: python3 -I joined.py <dump prefix before> <dump prefix after> [kind of day]
# Lists trips that were two or more trips before and are one now. Stops are known by name and position, so numbers may change.
import json,sys
from collections import defaultdict
A,B=sys.argv[1:3];kinds=sys.argv[3:] or["weekday","friday","saturday","sunday"];f=lambda s:"%02d:%02d"%(s//3600%24,s//60%60)
def read(p,k):
    N=json.load(open(p+"_names.json"));out=[]
    for l in open(f"{p}_{k}.txt"):
        v=list(map(int,l.split()));at=lambda i:(N[i][0],round(N[i][1],3),round(N[i][2],3))
        # hops: from, leaves, to, arrives
        h=[];fr=at(v[1])
        for i in range(3,len(v),3):h.append((fr,v[i+2],at(v[i]),v[i+1]));fr=at(v[i])
        out.append((v[0],h))
    return out
total=defaultdict(int)
for k in kinds:
    old,new=read(A,k),read(B,k);whole={(m,tuple(h)) for m,h in old};first=defaultdict(list)
    for m,h in old:first[m,h[0]].append(h)
    whole_new={(m,tuple(h)) for m,h in new};n=0;seen=set()
    for m,h in new:
        if (m,tuple(h)) in whole:continue
        i=0;parts=[]
        while i<len(h):
            fit=[o for o in first[m,h[i]] if h[i:i+len(o)]==o and (m,tuple(o)) not in whole_new]
            if not fit:break
            o=max(fit,key=len);parts.append(o);i+=len(o)
        if i<len(h) or len(parts)<2:continue
        n+=1;total[k,m]+=1
        cuts=[(p[-1][2][0],f(p[-1][3]),f(q[0][1])) for p,q in zip(parts,parts[1:])]
        print(k,"train" if m==2 else "mode %d"%m,h[0][0][0],f(h[0][1]),">",h[-1][2][0],f(h[-1][3]),"| joined at",*("%s %s/%s"%c for c in cuts))
    print("#",k,"before",len(old),"after",len(new),"joined",n)
print("#",dict(total))
