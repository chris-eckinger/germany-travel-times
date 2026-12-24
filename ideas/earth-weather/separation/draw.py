# draw.py OUT : how many vehicles between two random residents, at any speed and on the quickest trip (from OUT/r480_*)
import sys,glob,numpy as np
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
O=sys.argv[1];a=np.concatenate([np.fromfile(x,'<i4').reshape(-1,10) for x in sorted(glob.glob(O+'/r480_?'))]);a=a[a[:,-1]<9999];q=a[:,-1:]
plt.rcParams['font.family']=['Inter','DejaVu Sans'];f=plt.figure(figsize=(10,5.9),dpi=170,facecolor='#fcfcfb');I='#111111';G='#52514e'
f.text(.03,.925,'How many vehicles apart are two people in Germany?',fontsize=19,weight='bold',color=I)
f.text(.03,.875,'Two residents picked at random; one sets out to the other on a weekday at 8:00 by train, bus, tram or ferry',fontsize=10,color=G)
for j,(k,h) in enumerate((((a<9999).argmax(1)+1,'With as few vehicles as possible'),((a<=q).argmax(1)+1,'On the quickest trip'))):
    t=a[np.arange(len(a)),k-1].mean();n=np.bincount(np.minimum(k,8),minlength=9)[1:]*100/len(k);print(h,n.round(1),k.mean(),t)
    b=f.add_axes([.1+.48*j,.15,.37,.52]);b.set_facecolor('none');y=np.arange(8);b.barh(y,n,height=.74,color='#256abf');b.invert_yaxis();b.set_yticks(y,[*'1234567','8 or more'],fontsize=10.5,color=I);b.set_xticks([]);b.tick_params(length=0);[z.set_visible(False) for z in b.spines.values()];b.set_xlim(0,43)
    for i,z in enumerate(n): b.text(z+.7,i,'under 1%' if 0<z<.5 else f'{z:.0f}%',va='center',fontsize=10.5,color=I)
    f.text(.03+.48*j,.77,h,fontsize=13,weight='bold',color=I);f.text(.03+.48*j,.725,f'{k.mean():.1f} vehicles and {int(t)//60}:{int(round(t))%60:02d} hours on average',fontsize=10,color=G)
f.text(.03,.03,'Share of pairs by number of vehicles. Arrival within 24 hours; up to 30 minutes on foot to and from the stops, or to the nearest one. Timetable: DELFI e.V., provided by gtfs.de, changed, CC BY 4.0\n(creativecommons.org/licenses/by/4.0). Walking paths: © OpenStreetMap contributors, ODbL (openstreetmap.org/copyright). Residents: Statistische Ämter des Bundes und der Länder,\nZensus 2022, changed, dl-de/by-2-0 (govdata.de/dl-de/by-2-0). Own calculation.',fontsize=6.3,color='#6b6a66',linespacing=1.6)
f.savefig('separation.png')
