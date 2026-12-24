import sys,glob,json
from PIL import Image,ImageChops
for a in sorted(glob.glob(sys.argv[1]+'/*-a.png')):
    x,y=Image.open(a).convert('RGB'),Image.open(a[:-5]+'b.png').convert('RGB'); d=ImageChops.difference(x,y).convert('L').point(lambda v:255 if v>12 else 0)
    q=json.load(open(a[:-6]+'.json')); d.paste(0,tuple(int(v) for v in (max(0,q[0]-4),max(0,q[1]-4),q[2]+4,q[3]+4)))
    n=sum(1 for v in d.getdata() if v); print(f"{100*n/d.width/d.height:6.1f} % {a.split('/')[-1][:-6]}")
