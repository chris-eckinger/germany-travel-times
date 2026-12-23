# a small rose at every small area: how far one gets in an hour in each of 12 directions, and an arrow where the reachable land lies
import json,numpy as np,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
fig,ax=plt.subplots(2,3,figsize=(15,10.5),dpi=110)
for a,f in zip(ax.flat,('Frankfurt','Prague','Leeds','Toulouse','Goteborg','Tartu')):
    D=json.load(open(f+'.json'));rd=D['round'];la,lo,w=[np.array([q[i] for q in rd],float) for i in(2,3,4)];F=np.array(D['from'],float);P=D['prepared'];c=np.cos(np.radians(P[0][2]));x0,y0=P[0][3],P[0][2]
    X=(lo-x0)*111.32*c;Y=(la-y0)*110.57;lean=[];lim=26
    k=w>0;a.scatter(X[k],Y[k],s=np.clip(w[k]/60,.5,30),c='#d9d7d0',lw=0)
    mx=np.mean([(q[3]-x0)*111.32*c for q in P]);my=np.mean([(q[2]-y0)*110.57 for q in P])
    for i,q in enumerate(P):
        px=(q[3]-x0)*111.32*c;py=(q[2]-y0)*110.57;dx,dy=X-px,Y-py;d=np.hypot(dx,dy);b=(np.degrees(np.arctan2(dx,dy))+15)%360//30;ok=F[i]<=60
        r=np.array([np.sqrt((ok&(b==s)).sum()*5.16*12/np.pi) for s in range(12)]);r=(np.roll(r,1)+2*r+np.roll(r,-1))/4
        t=np.radians(np.arange(12)*30);sc=.17;a.fill(px+sc*r*np.sin(t),py+sc*r*np.cos(t),color='#2a78d6',alpha=.55,lw=0)
        if ok.sum(): m=np.array([dx[ok].mean(),dy[ok].mean()]);R=np.sqrt(ok.sum()*5.16/np.pi);lean.append(np.hypot(*m)/R);a.annotate('',(px+m[0]*.6,py+m[1]*.6),(px,py),arrowprops=dict(arrowstyle='-|>',color='#0b0b0b',lw=1,mutation_scale=8))
    a.set_xlim(mx-lim,mx+lim);a.set_ylim(my-lim,my+lim);a.set_aspect('equal');a.set_xticks([]);a.set_yticks([]);a.set_title(f,loc='left',fontsize=13);[s.set_visible(False) for s in a.spines.values()];print(f,'lean, middle and largest',np.round([np.median(lean),max(lean)],2))
plt.tight_layout();plt.savefig('roses.png')
