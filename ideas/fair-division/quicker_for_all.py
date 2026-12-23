# Idea 1 for the card: the largest X so that one inhabited tile saves everybody at least X minutes against a tile. python3 quicker_for_all.py <numbers of prepare.py>
import numpy as np, sys; P = sys.argv[1]
N=open(P + '/order').read().split();T=np.round(np.fromfile(P + '/times.f32',np.float32).reshape(23,-1)).astype(np.int16);st=np.fromfile(P + '/stations.i32',np.int32);lat=np.load(P + '/lat.npy');lon=np.load(P + '/lon.npy')
near=lambda k:N[min(range(23),key=lambda j:(lat[st[j]]-lat[k])**2+((lon[st[j]]-lon[k])*.63)**2)]
for g in (['Hamburg','Berlin','Koeln','Muenchen'],['Koeln','Muenchen'],['Hamburg','Stuttgart'],['Frankfurt','Darmstadt','Hanau','Mainz','Hamburg'],['Berlin','Dresden','Nuernberg','Koeln','Bremen']):
  G=T[[N.index(x) for x in g]];print(g)
  for h in ('Kassel','Leipzig','Frankfurt','Hannover','Dresden','Nuernberg','Meschede','Muenster','Oberursel'):
    k=st[N.index(h)];d=(G[:,k][:,None]-G).min(0);o=d.argmax();print('  at %-10s %s  X=%3d at %.2f,%.2f (near %s) %s  tiles>=10: %d'%(h,G[:,k],d[o],lat[o],lon[o],near(o),G[:,o],(d>=10).sum()))
