"""Regular short changes: same station, same direction in and out, same gap of 3 or 4 minutes, at least four times a day. For reading by hand."""
import sys,os,numpy as np,collections
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import gaps
for c in sys.argv[1:]:
    R,v,row,s=gaps.cases(c);o=s['name_offsets'];u=s['names_utf8'].tobytes();name=lambda i:u[o[i]:o[i+1]].decode()
    w=(v[R[:,0]]==300);R=R[w];g=R[:,1]//60;K=collections.Counter(map(tuple,np.c_[R[:,0],R[:,3],R[:,4],g].tolist()))
    for k in range(9): print(c,'gap',k,'cases',int((g==k).sum()),'regular (4 or more a day)',sum(n for q,n in K.items() if q[3]==k and n>=4),'stations',len({q[0] for q,n in K.items() if q[3]==k and n>=4}))
    for q,n in sorted(((q,n) for q,n in K.items() if q[3] in(3,4)),key=lambda x:-x[1])[:14]: print('  ',name(q[0]),'| from',name(q[1]),'| to',name(q[2]),'|',q[3],'min |',n)
