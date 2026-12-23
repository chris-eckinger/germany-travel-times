from labels import *
from PIL import Image, ImageDraw
pop=np.fromfile(S+'/colpop.i32',np.int32).astype(float); R,_=rows(); O=overall(R); first=NA+NT; K=256; D=O[NT:NT+K,:K]; cells=np.arange(first,C); 
A=O[NT:NT+K]; G,t=fit(A[:,cells],D,1); w=pop[cells]; G=G[:,0]
def tree(p,tol=20):
    dp=O[p,:K]; par=np.full(K,-1)
    for s in range(K):
        sl=dp+D[:,s]-dp[s]; sl[s]=1e9; c=np.where((sl<=tol)&(dp<dp[s]-5))[0]
        if len(c): par[s]=c[np.argmax(dp[c])]
    fl=np.bincount(G,w,K); 
    for s in np.argsort(-dp):
        if par[s]>=0: fl[par[s]]+=fl[s]
    return par,fl
top=[]; roots=[]
rng=np.random.default_rng(5); ps=rng.choice(NT,40,False)
for p in ps:
    par,fl=tree(p); f=np.sort(fl)[::-1]/w.sum(); r=fl[par<0]/w.sum(); roots.append(np.sort(r)[::-1][:3].sum()); top.append([ (f>=x).sum() for x in (.05,.1,.25,.5)])
print('stations every trip of >=5,10,25,50% of residents passes (middle of 40 places)',np.median(top,axis=0)); print('three largest first gateways carry',np.quantile(roots,[.1,.5,.9]))
sel=[int(p) for p in ps if O[p,:K].min()<120][:4]
Wd,H=460,640; im=Image.new('RGB',(Wd*4,H*2),'white'); dr=ImageDraw.Draw(im); la0,la1,lo0,lo1=47.2,55.1,5.8,15.1
col=[(255,247,188),(254,217,118),(254,178,76),(240,130,70),(200,110,130),(140,100,160),(90,90,170),(60,70,130),(40,50,90)]; E=np.array([60,120,180,240,300,360,480,720])
for j,p in enumerate(sel):
    par,fl=tree(p); x=fl/w.sum(); band=np.digitize(O[p,cells],E)
    for i,law in enumerate((lambda v:14*v, lambda v:9*v**(1/3))):
        X=lambda a,b:(j*Wd+(a-lo0)/(lo1-lo0)*Wd, i*H+(la1-b)/(la1-la0)*H)
        for c,b in zip(cells,band):
            u,v=X(lo[c],la[c]); dr.rectangle((u-1,v-1,u+1,v+1),fill=tuple(int(255-(255-k)*.45) for k in col[b]))
        for s_ in np.argsort(x):
            q0=(slo[p],sla[p]) if par[s_]<0 else (lo[par[s_]],la[par[s_]]); 
            if x[s_]>.002: dr.line([X(*q0),X(lo[s_],la[s_])],fill=(110,0,30),width=max(1,round(law(x[s_]))))
        u,v=X(slo[p],sla[p]); dr.ellipse((u-6,v-6,u+6,v+6),fill='black')
import sys; im.save(sys.argv[1])
