# around you: every place keeps its direction from the start, its distance becomes the real travel time.  around.py PAGE.html (one file, times inside)
import sys,base64; from lib import *
W={'Berlin':(52.525,13.369),'Hamburg':(53.553,10.006),'München':(48.140,11.558),'Köln':(50.943,6.959),'Frankfurt':(50.107,8.663),'Leipzig':(51.345,12.381),'Stuttgart':(48.784,9.182),'Göttingen':(51.536,9.926),'Freiburg':(47.997,7.842),'Rostock':(54.078,12.131),'Passau':(48.574,13.451),'Trier':(49.757,6.652)}
L=dict(W,**{'Bremen':(53.083,8.814),'Dresden':(51.040,13.732),'Nürnberg':(49.446,11.082),'Hannover':(52.377,9.742),'Saarbrücken':(49.241,6.991),'Kiel':(54.315,10.132),'Erfurt':(50.972,11.038),'Konstanz':(47.659,9.177),'Emden':(53.370,7.195)})
first=NA+NT; R,_=rows(); T=overall(R)[NT:,first:]; LA,LO=la[first:],lo[first:]; c0,c1=51.2,10.3
x=(LO-c1)*111.2*np.cos(np.radians(c0)); y=(LA-c0)*111.2; out=[np.round(x*10).astype('<i2').tobytes(),np.round(y*10).astype('<i2').tobytes()]; meta_=[]
for n,(a,b) in W.items():
    d=km(sla[NT:NT+NA],slo[NT:NT+NA],a,b); i=int(np.argmin(d)); assert d[i]<4,(n,d[i])
    meta_.append([n,round(float((slo[NT+i]-c1)*111.2*np.cos(np.radians(c0))),1),round(float((sla[NT+i]-c0)*111.2),1)]); out.append(np.clip(np.round(T[i]/5),0,255).astype(np.uint8).tobytes()); print(n,'share of cells within 2, 4, 6, 8 h',[round(100*float((T[i]<=h*60).mean())) for h in (2,4,6,8)])
best=lambda a,b:(lambda d:int(min(np.where(d<4)[0],key=lambda j:float(np.median(T[:,j])))))(km(LA,LO,a,b))   # the best served cell within 4 km
lab=[[n,best(*v)] for n,v in L.items()]
page=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'around.template.html')).read().replace('/*N*/0',str(len(LA))).replace('/*M*/[]',json.dumps(meta_,ensure_ascii=False)).replace('/*L*/[]',json.dumps(lab,ensure_ascii=False)).replace('/*D*/',base64.b64encode(b''.join(out)).decode()); open(sys.argv[1],'w').write(page); print(len(page))
