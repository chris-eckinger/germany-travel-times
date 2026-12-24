import zipfile,io,json,sys
CC=dict(DE=0,LU=0,NL=0,DK=0,BE=0,CZ=0,SK=0,SI=0,IE=0,FI=0,EE=0,LV=0,LT=0,SE=0,NO=0,CY=0,IT=0,GB=0,FR=0,ES=0,RO=0)
L={"en","de","fr","nl","es","it","da","sv","pl","cs"}
T={}
for l in io.TextIOWrapper(zipfile.ZipFile("gn/cities15000.zip").open("cities15000.txt"),"utf8"):
    f=l.rstrip("\n").split("\t")
    if f[8] in CC and int(f[14])>=40000 and f[7]!="PPLX" and (f[8]!="IT" or f[10]=="17"): T[f[0]]=dict(name=f[1],cc=f[8],lat=float(f[4]),lon=float(f[5]),pop=int(f[14]),names=[])
for c in CC:
    for l in io.TextIOWrapper(zipfile.ZipFile(f"gn/alt-{c}.zip").open(f"{c}.txt"),"utf8"):
        f=l.rstrip("\n").split("\t")
        if f[1] in T and f[2] in L and "1" not in (f[6] if len(f)>6 else "",f[7] if len(f)>7 else ""): T[f[1]]["names"].append([f[2],f[3],f[4]=="1"])
json.dump(sorted(T.values(),key=lambda t:-t["pop"]),open("towns.json","w"),ensure_ascii=False)
print(len(T))
