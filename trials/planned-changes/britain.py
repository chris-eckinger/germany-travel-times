"""Recommended minimum interchange times out of the British national timetable (the white number in a black square; one letter per number in the text, o-acute = 4)
against ours. britain.py TEXT, the text of all tables (pdftotext -raw)."""
import sys,os,re,collections,json,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import gaps
C=collections.defaultdict(collections.Counter)
for l in open(sys.argv[1],errors='ignore'):
    m=re.match(r'^(.+?) \(\s*[A-Z ]{2,4}\)(.*)$',l)
    if not m: continue
    q=re.match(r"^[^0-9]*?([\u00f0-\u00ff])\s*[ad]\b",m[2])
    C[m[1].strip()][ord(q[1])-0xef if q else 0]+=1
pub={k:collections.Counter({a:b for a,b in v.items() if a}).most_common(1)[0][0] for k,v in C.items() if any(v[a]>=2 for a in v if a)}
two=[(k,dict(v)) for k,v in C.items() if len([a for a in v if a and v[a]>2])>1];print(len(C),'stations read,',len(pub),'with a square; more than one number:',two)
print(sorted(collections.Counter(pub.values()).items()))
R,v,row,s=gaps.cases('great-britain');o=s['name_offsets'];u=s['names_utf8'].tobytes();key=lambda n:re.sub(r'[^a-z]','',re.sub(r'\b(rail|railway|train)?\s*station\b|\(.*?\)|^london ','',n.lower()).replace('&','and'))
ours=collections.defaultdict(list)
for i in np.flatnonzero(s['train_station']): ours[key(u[o[i]:o[i+1]].decode())].append(i)
n=np.bincount(R[:,0],minlength=len(v));hit={k:max(ours[key(k)],key=lambda i:n[i]) for k in pub if key(k) in ours}
print('matched',len(hit),'not:',[k for k in pub if k not in hit])
D=sorted(((pub[k]-v[i]//60,int(pub[k]),int(v[i]//60),k,int(n[i])) for k,i in hit.items()),reverse=True);print(sorted(collections.Counter(int(d[0]) for d in D).items()));print('; '.join(f'{k} {a} ({b})' for d,a,b,k,_ in D))
big=[u[o[i]:o[i+1]].decode() for i in np.flatnonzero((v>300)&(s['train_station']>0)) if i not in hit.values()];print('ours over 5, no square:',big)
S,g=R[:,0],R[:,1]/60;off=np.full(len(v),5);[off.__setitem__(i,pub[k]) for k,i in hit.items()]
print('changes a day that we allow and the railway does not:',int(((g*60>=v[S])&(g<off[S])).sum()),'; the other way round:',int(((g*60<v[S])&(g>=off[S])).sum()),'of',len(g))
h=R[:,2]/60
for x in sorted(set(off[S])):
    q=off[S]==x
    if q.sum()<2000: continue
    e=np.array([np.sum(np.clip(h[q]-k,0,1)/h[q]) for k in range(17)]);c=np.histogram(g[q],np.arange(18))[0]
    print(int(x),len(np.unique(S[q])),int(q.sum()),' '.join(f'{z:4.2f}' for z in c/e))
np.savez(os.environ['WORK']+'/ct/gb.npz',off=off)
