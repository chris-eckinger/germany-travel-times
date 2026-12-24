import json,sys,statistics as st
rows=[json.loads(l) for l in open(sys.argv[1])]
def g(s,l,sc,k,p):
    out=[]
    for d in rows:
        if (d['size'],d['line'],str(d['scenario']),d['kind'])!=(s,l,sc,k): continue
        v=d
        for q in p: v=v.get(q) if isinstance(v,dict) else None
        if v is not None: out.append(v)
    return out
def cell(y,l,div,dec):
    f=lambda x:f"{st.median(x)/div:.{dec}f} ({min(x)/div:.{dec}f}–{max(x)/div:.{dec}f})"
    m=st.median(y); r=st.median(l)/m if m>=(100 if div==1000 else 1) else None
    return f(y),f(l),(f"{r:.2f}" if r is not None else '–')
def table(title,items):
    print(f"\n{title}\n\n| | yardstick | live | live / yardstick |\n|---|---|---|---|")
    for name,a,p,div,dec in items:
        y,l=(g(*a,k,p) for k in('yardstick','live'))
        if y and l: c=cell(y,l,div,dec); print(f"| {name} | {c[0]} | {c[1]} | {c[2]} |")
Q=(('half','half'),('most','nearly all'),('done','finished'))
for s in('laptop','phone'):
    items=[]
    for sc,n in(('one','1 place'),('3','3 places'),('8','8 places'),('list49','list of 49')):
        for q,w in Q: items.append((f'{n}, first visit: {w}',(s,'fast',sc),('first',q),1000,1))
        items.append((f'{n}, second visit: nearly all',(s,'fast',sc),('again','most'),1000,1))
    items.append(('1 place, everything calculated, far regions too',(s,'fast','whole'),('quiet',),1000,1))
    table(f'**{s.capitalize()}, 50 Mbit/s: opening the page (s)**',items)
    items=[]
    for sc,n in(('one','1 place'),('3','3 places'),('8','8 places')):
        for q,w in Q: items.append((f'{n}, other direction: {w}',(s,'fast',sc),('direction',q),1000,1))
    for a in('friday','back to Mon-Thu','D-Ticket'):
        for q,w in Q: items.append((f'1 place, {a}: {w}',(s,'fast','one'),(a,q),1000,1))
    for a in('city view','back far out'):
        for q,w in Q: items.append((f'{a}: {w}',(s,'fast','move'),(a,q),1000,1))
    table(f'**{s.capitalize()}: changing something (s)**',items)
    table(f'**{s.capitalize()}: gaps between two pictures (ms)**',[(f'{n}: {w}',(s,'fast','move'),(a,q),1,0) for a,n in(('drag','dragging'),('zoomIn','zooming in'),('slider','time slider')) for q,w in(('usual','usual'),('slow','slow (95%)'),('worst','worst'))])
    table(f'**{s.capitalize()}: downloads (MB) and peak memory (MB, all browser processes, only the ratio counts)**',[(f'{n}: {w}',(s,'fast',sc),(q,),1,d) for sc,n in(('one','1 place'),('3','3 places'),('8','8 places'),('list49','list of 49')) for q,w,d in(('MBfirst','downloads',0),('peakMB','peak memory',0))])
table('**Phone, 10 Mbit/s, 1 place (s; downloads in MB)**',[(f'{n}: {w}',('phone','mobile','one'),(a,q),1000,1) for a,n in(('first','first visit'),('direction','other direction'),('friday','Friday'),('D-Ticket','D-Ticket'),('again','second visit')) for q,w in Q]+[('downloads',('phone','mobile','one'),('MBfirst',),1,0)])
