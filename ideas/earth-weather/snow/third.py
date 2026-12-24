# third.py WORK : what changes when one more place joins a list? (times of border-stops/estimate.py)
import sys,os
src=open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])),'../border-stops/estimate.py')).read();src=src[:src.index("j=te[:240];Yw,Ow=Y,O")];exec(src)
v=np.flatnonzero(np.isfinite(Y).mean(1)>.9);ok=np.isfinite(Y[v]).all(0);Q=Y[v][:,ok];h=XY(ll[org[v],0],ll[org[v],1]);x=xt[ok];r=np.random.default_rng(7);print('places',len(v),'tiles',ok.sum())
print('n -> n+1: other shade, two steps; best tenth of tiles kept; best area (middle of the best 1%) moves km, middle and one in ten; tiles nearer to the new than to the old places: get quicker / the others get slower')
for n in (1,2,3,4,6,8,12):
    o=[]
    for _ in range(300):
        l=r.choice(len(v),n+1,replace=False);a=Q[l[:n]].mean(0);b=Q[l].mean(0);c=np.digitize(b,B)-np.digitize(a,B);t=len(a)//10;u=len(a)//100
        A=np.argpartition(a,t)[:t];C=np.argpartition(b,t)[:t];p=x[np.argpartition(a,u)[:u]].mean(0);q=x[np.argpartition(b,u)[:u]].mean(0)
        near=np.hypot(*(x-h[l[n]]).T)<np.mean([np.hypot(*(x-h[k]).T) for k in l[:n]],0);o.append(((c!=0).mean(),(abs(c)>1).mean(),np.isin(C,A).mean(),np.hypot(*(p-q)),((b<a)==near).mean()))
    o=np.array(o);print(n,o[:,:3].mean(0).round(2),np.quantile(o[:,3],[.5,.9]).round(0),'guess by distance right',o[:,4].mean().round(2))
