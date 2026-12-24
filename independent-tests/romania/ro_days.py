import re,html,json,sys
from collections import defaultdict,Counter
S=sys.argv[1];src=open(S+"/ro_src.py").read().replace("[print(","[None and print(");import io,contextlib
g={"__name__":"x"}
sys.argv=["x",S]
with contextlib.redirect_stdout(io.StringIO()):exec(src,g)
extra=[(k,g["nm"].get(k)) for k in g["a"] if g["by"].get(k)];num=lambda s:re.search(r"\d{2,5}",s or "")
pages=open(S+"/ro_dl/b.html",errors="ignore").read().split("<page ")[1:];note=defaultdict(set);seen=set()
for pn,p in enumerate(pages,11):
    W=[(float(a),float(b),float(c),float(d),html.unescape(t)) for a,b,c,d,t in re.findall(r'<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">(.*?)</word>',p)]
    W.sort(key=lambda w:((w[1]+w[3])/2,w[0]));rows=[]
    for w in W:
        y=(w[1]+w[3])/2
        if rows and abs(y-rows[-1][0])<3:rows[-1][1].append(w)
        else:rows.append([y,[w]])
    head=[];text={};syms=[]
    for y,r in rows:
        r.sort();nums=[w for w in r if re.fullmatch(r"\d{2,5}[A-Z]?",w[4])]
        if len(nums)==len(r) and nums and all(len(w[4])>=3 for w in nums):head=nums;seen.update(re.match(r"\d+",w[4])[0] for w in nums);continue
        if any(w[4].startswith("Observa") for w in r):
            for w in r:
                if w[4].startswith("Observa") or not head:continue
                x=(w[0]+w[2])/2;h=min(head,key=lambda h:abs((h[0]+h[2])/2-x))
                if abs((h[0]+h[2])/2-x)<14:syms.append((re.match(r"\d+",h[4])[0],w[4]))
            continue
        if len(r)>3 and len(r[0][4])==1 and re.match(r"Circul|Nu|În|In|Varianta",r[1][4]):text[r[0][4]]=" ".join(w[4] for w in r[1:])
    for n,s in syms:
        for ch in s:
            if ch in text:note[n].add(text[ch])
def thursday(t):
    m=re.match(r"(Nu circul\S*|Circul\S*) [îi]n zilele de ([\d, sşi]+)",t)
    if not m:return None
    d=set(re.findall(r"[1-7]",m[2]));return ("4" in d)!=m[1].startswith("Nu")
c=Counter();L=defaultdict(list)
for k,n in extra:
    q=num(n);n=q[0] if q else None
    if n not in seen:s="number not found in the book"
    elif not note[n]:s="in the book, no note: daily"
    else:
        v=[thursday(t) for t in note[n]];hol=any(re.search(r"2[0-9]\.12\.2026 ?- ?1?\d\.01\.2027",t) for t in note[n])
        s=("runs on Thursdays" if True in v and False not in v else "NOT on Thursdays" if False in v and True not in v else "unclear note")+("; not in the school holidays" if hol else "")
    c[s]+=1;L[s].append((n,g["f"](k),sorted(note.get(n,()))))
print(len(extra),c)
for s in L:
    print("--",s)
    for x in L[s][:6 if s.startswith("runs") else 14]:print("  ",x[0],x[1],[t[:170] for t in x[2]])
# the other way round: trips of the source on 7 January that the book denies for Thursdays
bad=[]
for k in (g["src"]&g["our"]):
    q=num(g["nm"].get(k));n=q[0] if q else None;v=[thursday(t) for t in note.get(n,())]
    if v and False in v and True not in v:bad.append((n,g["f"](k),sorted(note[n])))
print("ours and source, but the book says not on Thursdays:",len(bad));[print("  ",b[0],b[1],[t[:150] for t in b[2]]) for b in bad[:12]]
