# Usage: python3 -I fr_cmp.py <dump prefix of the Paris set> <leaflet Meaux-Nanteuil as PDF>
import re,subprocess,sys,json
P,pdf=sys.argv[1:3];N=json.load(open(P+"_names.json"));f=lambda t:"%02d:%02d"%(t//60%24,t%60)
t=subprocess.run(["pdftotext","-layout",pdf,"-"],capture_output=True,text=True).stdout.splitlines()
B={};day=None;summer=False;rows={}
for l in t:
    if "Lundi au Vendredi" in l:day="weekday";summer="Période été" in l
    if "Le Samedi" in l:day="saturday";summer=False
    if "Le Dimanche" in l:day="sunday";summer=False
    v=[x.zfill(5) for x in re.findall(r"\d+:\d\d",l)]
    if summer or not v:continue
    if "Collot" in l or "Bordes Rouges" in l:
        k="Collot" if "Collot" in l else "Bordes";o=rows.get(day)
        if o and o[0]!=k and len(o[1])==len(v):
            a,b=(o[1],v);B.setdefault((day,o[0]+">"+k),set()).update(zip(a,b));rows[day]=None
        else:rows[day]=(k,v)
for d,k in(("weekday","weekday"),("weekday","friday"),("saturday","saturday"),("sunday","sunday")):
    M={"Collot>Bordes":set(),"Bordes>Collot":set()}
    for l in open(f"{P}_{k}.txt"):
        v=list(map(int,l.split()));n=[N[v[1]][0]]+[N[v[i]][0] for i in range(3,len(v),3)]
        if "Collot" not in n or "Bordes Rouges" not in n:continue
        T=lambda i:f((v[2] if i==0 else v[3*i+1])//60)
        for i,x in enumerate(n):
            for j in range(i+1,len(n)):
                if x=="Collot" and n[j]=="Bordes Rouges":M["Collot>Bordes"].add((T(i),T(j)))
                if x=="Bordes Rouges" and n[j]=="Collot":M["Bordes>Collot"].add((T(i),T(j)))
    for w in M:
        b=B.get((d,w),set());print(k,w,"book",len(b),"map",len(M[w]),"equal",len(b&M[w]),"book only",sorted(b-M[w])[:6],"map only",sorted(M[w]-b)[:6])
