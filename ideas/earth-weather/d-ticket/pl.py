import sys,numpy as np
sys.path.insert(0,sys.argv[1]);from lib import get
la=get('tiles.bin','latitude_e7','<i4')/1e7;lo=get('tiles.bin','longitude_e7','<i4')/1e7;R=[l.split()[0] for l in open(sys.argv[1]+'/bike15.txt')];C=dict(Frankfurt=(50.1072,8.6638),Berlin=(52.5250,13.3694),Muenchen=(48.1402,11.5600),Hamburg=(53.5528,10.0067),Goettingen=(51.5367,9.9265),Koeln=(50.9430,6.9583),Leipzig=(51.3455,12.3821),Trier=(49.7568,6.6525))
open('rand.txt','w').write(''.join(f'{t} 0\n' for t in R));T=[int(np.argmin(np.hypot((la-a)*110.6,(lo-b)*70))) for a,b in C.values()];open('city.txt','w').write(''.join(f'{t} 0\n' for t in T));open('names','w').write(' '.join(C))
