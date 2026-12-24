import json,sys
from PIL import Image,ImageDraw
S=sys.argv[1]; rows=['start','direction1','kindOfDay1','kindOfDay2','kindOfDay3','across1','ticket1']; label=['now','to','Friday','Saturday','Sunday','longest','D-Ticket']
im=Image.new('RGB',(7*125+5,3*145),'white'); d=ImageDraw.Draw(im)
E=[30,60,90,120,180,240,360,480,720,1440]
for y,s in enumerate(['one','three','village']):
    v=json.load(open(f'{S}/{s}.json')); a=v['start']
    for x,(r,l) in enumerate(zip(rows,label)):
        if r not in v: continue
        im.paste(Image.open(f'{S}/{s}-{r}.png').convert('RGB').resize((120,120),Image.LANCZOS),(5+x*125,y*145+18)); d.text((8+x*125,y*145+4),l,fill='black')
        p=[(p,q) for p,q in zip(a,v[r]) if p and q]; st=lambda m:sum(m>=e for e in E)
        ch=sorted(abs(q-p) for p,q in p); 
        if r!='start': print(s,l,'points',len(p),'other colour %d%%'%(100*sum(st(m)!=st(n) for m,n in p)/len(p)),'median change',round(ch[len(ch)//2]),'>30min %d%%'%(100*sum(c>30 for c in ch)/len(ch)))
im.save(f'{S}/thumbs.png')
