# Of 49 cities the nearest tiles: writes eu49, eunames, eula.npy, eulo.npy
import numpy as np,struct
C="""Aachen 50.776 6.084;Augsburg 48.366 10.894;Bamberg 49.892 10.887;Berlin 52.513 13.327;Bremen 53.079 8.802;Dresden 51.050 13.738;Erfurt 50.978 11.029;Frankfurt 50.110 8.682;Freiburg 47.995 7.850;Göttingen 51.534 9.932;Hamburg 53.551 9.993;Hannover 52.375 9.738;Karlsruhe 49.009 8.404;Köln 50.937 6.960;Leipzig 51.340 12.375;Mainz 49.993 8.247;München 48.137 11.575;Münster 51.962 7.626;Passau 48.574 13.457;Rostock 54.092 12.099;Saarbrücken 49.240 6.997;Stuttgart 48.775 9.182;Würzburg 49.791 9.953;Greifswald 54.096 13.381;Konstanz 47.660 9.175;
Amsterdam 52.374 4.890;Utrecht 52.091 5.122;Groningen 53.219 6.567;Eindhoven 51.441 5.478;Maastricht 50.851 5.691;Bruxelles 50.847 4.352;Gent 51.054 3.725;Liège 50.633 5.568;Antwerpen 51.219 4.402;Luxembourg 49.611 6.130;Praha 50.083 14.435;Brno 49.195 16.608;Ostrava 49.835 18.293;Plzeň 49.747 13.378;København 55.676 12.568;Aarhus 56.153 10.204;Odense 55.396 10.389;Aalborg 57.048 9.919;Hradec 50.215 15.810;Olomouc 49.593 17.278;Esbjerg 55.467 8.460;Brugge 51.197 3.217;Kiel 54.315 10.132;Magdeburg 52.130 11.627"""
names=[];pt=[]
for x in C.replace('\n','').split(';'):
    n,a,o=x.rsplit(' ',2);names.append(n);pt.append((float(a),float(o)))
b=open('all/tiles.bin','rb').read();n=4395813
la=np.frombuffer(b,'<i4',n,264)/1e7;lo=np.frombuffer(b,'<i4',n,17583520)/1e7
of=np.frombuffer(b,'<i4',n+1,35166776)
T=[int(((la-a)**2+((lo-o)*np.cos(np.radians(a)))**2).argmin()) for a,o in pt]
assert len(set(T))==49
print(*T,file=open('eu49','w'));print('\n'.join(f'{x} {t} {of[t+1]-of[t]}' for x,t in zip(names,T)),file=open('eunames','w'));np.save('eula.npy',la.astype('f4'));np.save('eulo.npy',lo.astype('f4'))
