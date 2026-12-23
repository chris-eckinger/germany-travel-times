import numpy as np
from container import read_container
N=int(open('N').read());c=np.load('cnt.npy');ll=np.load('ll.npy');K=['reb_weekday','reb_friday','new_weekday','new_friday'];M=[np.fromfile(k+'.out','<f4').reshape(-1,N) for k in K]
h,s=read_container('new/stations.bin');of=s['name_offsets'];nm=s['names_utf8'].tobytes();name=lambda i:nm[of[i]:of[i+1]].decode()
B=[15,30,40,50,60,90,120,180,240,300,360,480]
def cmp(t,i,j):
    u=(np.maximum(c[i],c[j])>=10)[None]&(np.minimum(M[i],M[j])>30)&(np.minimum(M[i],M[j])<480);d=(M[j]-M[i])[u];w=np.broadcast_to(np.sqrt(np.maximum(c[i],c[j])),u.shape)[u];print(t,'>=5 min',np.average(abs(d)>=5,weights=w).round(3),'>=10',np.average(abs(d)>=10,weights=w).round(3),'other colour step',np.average(np.digitize(M[i][u],B)!=np.digitize(M[j][u],B),weights=w).round(3))
cmp('repair, weekday',0,2);cmp('repair, friday',1,3);cmp('weekday to friday, before',0,1);cmp('weekday to friday, after',2,3)
D=[]
for i,j in((0,2),(1,3)):
    lo=np.minimum(M[i],M[j]);u=(lo>30)&(lo<480);D.append(np.where(u.sum(0)>=5,np.nansum((M[j]-M[i])*u,0)/np.maximum(u.sum(0),1),np.nan))
a,b=D;ok=np.isfinite(a+b)&(c.max(0)>=10);S=np.where(np.sign(a)==np.sign(b),np.sign(a)*np.minimum(abs(a),abs(b)),0);print('stops',ok.sum())
r=(c[2]+c[3]+1)/(c[0]+c[1]+1)
for t in(5,10,30): k=ok&(abs(S)>=t);print(t,'min: better',(ok&(S<=-t)).sum(),'worse',(ok&(S>=t)).sum(),'| calls within 10%:',((r[k]>.9)&(r[k]<1.1)).mean().round(2))
def groups(m,sign):
    i=np.where(m)[0];g=np.round(ll[i]/[.18,.28]).astype(int);u,v,n=np.unique(g,axis=0,return_inverse=True,return_counts=True);v=v.ravel()
    for q in np.argsort(-n)[:9]: x=i[v==q];y=x[np.argmax(c[:,x].max(0))];print('  ',n[q],'stops near',ll[x].mean(0).round(2),name(y),'min',np.median(S[x]).round(),'calls',c[:,y].tolist())
print('better by 10+');groups(ok&(S<=-10),-1);print('worse by 10+');groups(ok&(S>=10),1);print('worse although calls within 10%');groups(ok&(S>=10)&(r>.9)&(r<1.1),1)
