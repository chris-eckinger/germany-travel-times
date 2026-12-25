# Idea 72: the picture. edge_picture.py <scratch folder> with edge/a.json from edge.js.
import json,sys,numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
S=sys.argv[1]; D=json.load(open(S+'/edge/a.json')); T=D['tiles']; la,lo,p=(np.array(T[k],float) for k in('la','lo','p'))
F,ax=plt.subplots(1,2,figsize=(10.4,7.2),dpi=125,facecolor='#fcfcfb')
for x,n in zip(ax,('Göttingen','Aachen')):
    r=D[n]; a,b=np.array(r['alone']),np.array(r['joined']); g=a-b; ok=(a>0)&(b>0)
    x.scatter(lo[ok],la[ok],s=.05,c='#e4e3dc',linewidths=0,rasterized=True)
    for u,v,c in((5,15,'#86b6ef'),(15,30,'#2a78d6'),(30,1e9,'#104281')):
        m=ok&(g>=u)&(g<v); x.scatter(lo[m],la[m],s=.9,c=c,linewidths=0,rasterized=True)
    x.plot(r['at'][1],r['at'][0],'o',ms=8,mfc='#0b0b0b',mec='#fcfcfb'); x.text(r['at'][1]+.25,r['at'][0],n,va='center',fontsize=11,color='#0b0b0b'); x.set_aspect(1/np.cos(np.radians(51))); x.axis('off')
F.text(.04,.95,'Without the neighbours’ timetables, only a thin edge of Germany is wrong',fontsize=15,color='#0b0b0b')
for i,(c,t) in enumerate((('#86b6ef','5 to 15 minutes too long'),('#2a78d6','15 to 30'),('#104281','over 30'),('#e4e3dc','less than 5, or right'))): F.text(.04+[0,.24,.36,.47][i],.91,'■',color=c,fontsize=13); F.text(.06+[0,.24,.36,.47][i],.911,t,fontsize=10,color='#52514e')
F.text(.04,.03,'Average by day, Mon–Thu, from the marked place. Compared: Germany’s timetable alone, and with those of DK, NL, BE, LU, FR, CZ.\nGermany: DELFI e.V., provided by gtfs.de, CC BY 4.0; the others: see the source list on the page.',fontsize=8,color='#52514e')
F.subplots_adjust(.02,.08,.98,.9,.02); F.savefig(S+'/edge/edge.png')
