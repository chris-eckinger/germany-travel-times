"""A trip one knows by heart against the map: average by day with the wait, less the usual trip (middle one, wait left out) and the quickest of the day. Reads h180.bin of honest.c (80 stations, 20,000 homes)."""
import numpy as np
a=np.fromfile('h180.bin','<f4').reshape(-1,20000,6); t,q,m=[a[:,:,i] for i in (0,2,3)]
for lo,hi in ((15,30),(30,45),(45,60),(60,90),(90,120)):
    k=(t>=lo)&(t<hi)&(q<1e5); print(lo,hi,k.sum(),'less the usual trip',np.round(np.percentile((t-m)[k],[10,50,90])),'less the quickest',np.round(np.percentile((t-q)[k],[10,50,90])))
