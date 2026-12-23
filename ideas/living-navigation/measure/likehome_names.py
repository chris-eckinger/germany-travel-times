# examples with names: town centres typed by hand, each with the big station nearest to it (at most 3 km)
from lib import *
T='''Göttingen 51.536 9.926|Kassel 51.313 9.447|Fulda 50.554 9.684|Freiburg 47.997 7.842|Trier 49.757 6.652|Passau 48.574 13.451|Rostock 54.078 12.131|Kiel 54.315 10.132|Flensburg 54.774 9.437|Erfurt 50.972 11.038|Jena 50.925 11.588|Dresden 51.040 13.732|Leipzig 51.345 12.381|Regensburg 49.012 12.099|Ulm 48.399 9.983|Konstanz 47.659 9.177|Münster 51.957 7.635|Osnabrück 52.273 8.062|Bremen 53.083 8.814|Oldenburg 53.144 8.223|Würzburg 49.802 9.936|Bamberg 49.901 10.899|Bayreuth 49.950 11.580|Saarbrücken 49.241 6.991|Mannheim 49.480 8.470|Heidelberg 49.404 8.676|Karlsruhe 48.994 8.400|Stuttgart 48.784 9.182|Nürnberg 49.446 11.082|Augsburg 48.365 10.886|Hannover 52.377 9.742|Braunschweig 52.252 10.540|Magdeburg 52.130 11.627|Halle 51.477 11.987|Cottbus 51.751 14.325|Stralsund 54.309 13.077|Greifswald 54.090 13.369|Schwerin 53.635 11.407|Lübeck 53.867 10.670|Marburg 50.819 8.774|Gießen 50.580 8.663|Siegen 50.876 8.016|Koblenz 50.351 7.589|Aachen 50.768 6.091|Bielefeld 52.029 8.533|Paderborn 51.713 8.741|Chemnitz 50.840 12.931|Görlitz 51.147 14.979|Kempten 47.713 10.317|Rosenheim 47.850 12.119|Ingolstadt 48.745 11.437|Tübingen 48.516 9.055|Emden 53.370 7.195|Wilhelmshaven 53.519 8.117|Hof 50.308 11.923|Plauen 50.505 12.130|Gera 50.883 12.077|Bonn 50.732 7.097|Darmstadt 49.873 8.630|Mainz 50.001 8.259'''
first=NA+NT; R,_=rows(); R=np.asarray(R)[:,first:].astype(np.float32)/10; pop=np.fromfile(S+'/colpop.i32',np.int32)[first:].astype(np.float32); day=(2*R[...,0]+R[...,1]+2*R[...,2])/5
ST=np.array([30,45,60,90,120,180,240,300]); lg=lambda x:np.log2(x+2000); cur=lambda T:np.stack([(pop*(T<=s)).sum(1) for s in ST],1); C1,N1=lg(cur(day)),lg(cur(R[...,3])); names=[];idx=[]
for t in T.split('|'):
    n,a,b=t.rsplit(' ',2); d=km(sla[NT:],slo[NT:],float(a),float(b)); 
    if d.min()<3: names.append(n); idx.append(NT+int(np.argmin(d)))
idx=np.array(idx); print(len(idx),'towns')
for i,n in enumerate(names):
    d=np.abs(C1[idx]-C1[idx[i]]).mean(1); d[km(sla[idx],slo[idx],sla[idx[i]],slo[idx[i]])<50]=99; o=np.argsort(d)[:2]
    print(n,'~',', '.join(f'{names[j]} ({100*(2**d[j]-1):.0f}% off, night {100*(2**np.abs(N1[idx[j]]-N1[idx[i]]).mean()-1):.0f}%)' for j in o))
