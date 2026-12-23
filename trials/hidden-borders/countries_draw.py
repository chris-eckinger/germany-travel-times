import os
import json,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
W=os.environ['WORK']+'/eu/';r=[x for x in json.load(open(W+'out.json')) if x[3]>=100 and x[4]<50]
r=[(x[0],f'{x[1]} – {x[2]}',x[5],x[6]) for x in r]
fig,a=plt.subplots(figsize=(8,6.6),dpi=200);fig.patch.set_facecolor('#fcfcfb');a.set_facecolor('#fcfcfb')
base=[(8.5,'Germany: county line'),(15.1,'Germany: state line')]
rows=[(b,n,None,None) for b,n in base]+r;rows.sort(key=lambda x:x[0])
for i,(v,n,l,h) in enumerate(rows):
    a.barh(i,v,height=.62,color='#2a78d6' if l is not None else '#b5b3ac')
    if l is not None:a.plot([l,h],[i,i],color='#0b0b0b',lw=1,alpha=.55)
    a.text(max(v,h or 0)+1.2,i,f'{v:.0f}%' if l is not None else f'{v:.1f}%',va='center',fontsize=9,color='#0b0b0b')
a.set_yticks(range(len(rows)),[x[1] for x in rows],fontsize=9);a.tick_params(length=0,colors='#52514e');a.set_xlim(0,122);a.set_xticks([0,25,50,75,100],['0','25%','50%','75%','100%'])
for s in a.spines.values():s.set_visible(False)
a.grid(axis='x',color='#e1e0d9',lw=.8);a.set_axisbelow(True)
fig.text(.02,.965,'How much longer a journey takes if it crosses the border',fontsize=13,color='#0b0b0b',weight='bold')
fig.text(.02,.93,'Public transport, weekday, places 4 to 40 km apart, compared with journeys as far within one country.\nThin line: range in which 90% of the repeats with other areas lie. Grey: lines inside Germany.',fontsize=9,color='#52514e',va='top')
fig.subplots_adjust(left=.29,right=.97,top=.85,bottom=.05);fig.savefig(os.path.join(os.path.dirname(os.path.abspath(__file__)),'national.png'))
