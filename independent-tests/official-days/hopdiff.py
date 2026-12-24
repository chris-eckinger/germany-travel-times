# Usage: python3 -I hopdiff.py <dump prefix before> <dump prefix after>: rides between two stops that are gone or new, per kind of day (transport, stops, times).
import json,sys
from collections import Counter
A,B=sys.argv[1:3];f=lambda s:"%02d:%02d"%(s//3600%24,s//60%60)
def read(p,k):
    N=[(n[0],round(n[1],3),round(n[2],3)) for n in json.load(open(p+"_names.json"))];c=Counter()
    for l in open(f"{p}_{k}.txt"):
        v=list(map(int,l.split()));a=v[1]
        for i in range(3,len(v),3):c[hash((v[0],N[a],v[i+2],N[v[i]],v[i+1]))]+=1;a=v[i]
    return c
for k in("weekday","friday","saturday","sunday"):
    x=read(A,k);y=read(B,k);print(k,"rides before",sum(x.values()),"gone",sum((x-y).values()),"new",sum((y-x).values()),flush=True)
