# The picture of section 14.   D=<folder of point 2> python3 equal_picture.py COLOURS.json OUT.jpg   (COLOURS: the page's colours as a list of [r,g,b])
import sys
from equal import *
CITY={'Hamburg':(53.553,10.007),'Berlin':(52.525,13.369),'Köln':(50.943,6.959),'München':(48.140,11.558),'Frankfurt':(50.107,8.663),'Leipzig':(51.345,12.381),'Stuttgart':(48.784,9.182),'Dresden':(51.040,13.732),'Freiburg':(47.997,7.841),'Bremen':(53.083,8.814),'Münster':(51.957,7.635),'Nürnberg':(49.446,11.082),'Hannover':(52.377,9.741),'Rostock':(54.078,12.131)}
sla=np.fromfile(S+'/srclat.i32','<i4')/1e7; slo=np.fromfile(S+'/srclon.i32','<i4')/1e7
ix={}
for n,(a,b) in CITY.items():
    d=km(sla[esn],slo[esn],a,b); 
    if d.min()<4: ix[n]=esn[d.argmin()]
print(len(ix),'cities found',list(ix))
def nearname(j): 
    d={n:float(km(la[j],lo[j],*CITY[n])) for n in CITY}; n=min(d,key=d.get); return f'{n} {d[n]:.0f} km'
from PIL import Image,ImageDraw,ImageFont
import json
PAL=[tuple(c) for c in json.load(open(sys.argv[1]))]
F=lambda s,b=0:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
G=['Berlin','München','Freiburg']; TAP=(50.554,9.684); W,H=760,980
t=O[[ix[g] for g in G]].astype(float); v=fair(t); keep=pop>0
px=lambda a,o:((np.asarray(o)-5.7)/(15.2-5.7)*W, 90+(55.1-np.asarray(a))/(55.1-47.2)*(H-130))
x,y=px(la,lo); tap=np.where(keep&(km(la,lo,*TAP)<6),v,9e9).argmin(); best=v[keep].min(); D=t-t[:,[tap]]
im=Image.new('RGB',(2*W,H),'white'); d=ImageDraw.Draw(im); WHO=[(33,102,172),(27,140,80),(200,90,20)]
def dot(i,c,off): d.rectangle((x[i]+off-1.6,y[i]-1.6,x[i]+off+1.6,y[i]+1.6),fill=c)
for i in np.flatnonzero(keep): dot(i,PAL[int(np.digitize(v[i],B))],0)
eq=np.digitize(v,B)<=np.digitize(v[tap],B)
for i in np.flatnonzero(keep&~eq): dot(i,(225,225,225),W)
for i in np.flatnonzero(keep&eq):
    g=int(D[:,i].argmin()); s=min(1,max(.18,-D[g,i]/90)); c=tuple(int(255-(255-u)*s) for u in WHO[g]) if D[g,i]<-10 else (150,150,150); dot(i,c,W)
def lab(a,o,s,off,b=0,dy=8,dx=10):
    X,Y=px(a,o); X=float(X)+off; Y=float(Y); d.ellipse((X-5,Y-5,X+5,Y+5),fill='black',outline='white'); d.text((X+dx,Y-dy),s,fill='black',font=F(17,b),stroke_width=3,stroke_fill='white')
for off in (0,W):
    for g in G: lab(*CITY[g],{'München':'Munich'}.get(g,g),off,1,dy=8,dx=-62 if g=='Berlin' and off else 10)
    lab(*TAP,'Fulda',off); lab(50.973,11.038,'Erfurt',off)
d.text((16,10),'The map by "Short and fair" for three people',fill='black',font=F(20,1)); d.text((16,38),'Fulda and Erfurt have the same colour',fill=(70,70,70),font=F(16))
d.text((W+16,10),'After tapping Fulda: same colour or better, and for whom?',fill='black',font=F(19,1))
d.text((W+16,38),'Colour: who gains most time against Fulda (stronger = more)',fill=(70,70,70),font=F(16)); X0=W+16
for g,c in zip(G,WHO): d.rectangle((X0,64,X0+14,78),fill=c); d.text((X0+20,62),{'München':'Munich'}.get(g,g),fill='black',font=F(15)); X0+=110
d.rectangle((X0,64,X0+14,78),fill=(150,150,150)); d.text((X0+20,62),'about the same',fill='black',font=F(15))
im.save(sys.argv[2],quality=88); er=np.where(keep&(km(la,lo,50.973,11.038)<6),v,9e9).argmin()
print('best',best,'Fulda',v[tap],t[:,tap],'Erfurt',v[er],t[:,er],'cells as good',int((keep&eq).sum()),'residents',int(pop[keep&eq].sum()))
print('colour steps',np.digitize([v[tap],v[er]],B)); print([int((D[:,keep&eq].argmin(0)==k).sum()) for k in range(3)])
