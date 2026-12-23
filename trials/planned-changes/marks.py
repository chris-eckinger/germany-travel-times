"""Minimum change times (the half-filled circle behind a station's name) from the Czech line timetables. marks.py FOLDER OUT.json"""
import sys,glob,re,json,collections,pypdf
C=collections.defaultdict(collections.Counter);glyph=collections.Counter()
for f in sorted(glob.glob(sys.argv[1]+'/*.pdf')):
    try: r=pypdf.PdfReader(f)
    except Exception as e: print('unread',f,e);continue
    for p in r.pages:
        out=[];p.extract_text(visitor_text=lambda t,cm,tm,fd,fs:out.append((round(tm[5],0),tm[4],t.strip(),(fd or {}).get('/BaseFont',''))) if t.strip() else None)
        rows=collections.defaultdict(list)
        for y,x,t,b in out: rows[y].append((x,t,b))
        for y,v in rows.items():
            v.sort();n=[i for i,(x,t,b) in enumerate(v) if 38<x<60 and len(t)>2 and t[0].isalpha()]
            if not n: continue
            i=n[0];tail=' '.join(t for x,t,b in v[i:] if x<240)
            for m in re.finditer(r'([\uf000-\uf0ff])(\d{1,2})(?:/(\d{1,2}))?(?=\s|$|[\uf000-\uf0ff])',tail): glyph[hex(ord(m[1]))+('/' if m[3] else '')]+=1
            C[re.split(r'\s+\d|\s*[\uf000-\uf0ff]',v[i][1])[0].strip()][tail]+=1
print(glyph.most_common(12));json.dump({k:list(v) for k,v in C.items()},open(sys.argv[2],'w'),ensure_ascii=False)
for k in ['Beroun','Praha-Smíchov','Zadní Třebaň','Smržovka']: print(k,[ascii(x) for x in list(C.get(k,{}))[:3]])
