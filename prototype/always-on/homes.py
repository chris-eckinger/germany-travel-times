import numpy as np,json
E='../europe/';O='../out4/';off=np.fromfile(O+'offsets.i4','<i4');num=np.fromfile(O+'numbers.i4','<i4');part=np.fromfile(O+'part.i4','<i4')
to=np.fromfile(E+'tile_accessOffsets.Uint32Array','<u4').astype(int);ts=np.fromfile(E+'tile_accessStations.Int32Array','<i4');tw=np.fromfile(E+'tile_accessSeconds.Uint16Array','<u2');la=np.fromfile(E+'tile_latitudeE7.Int32Array','<i4')/1e7;lo=np.fromfile(E+'tile_longitudeE7.Int32Array','<i4')/1e7
D={}
for l in list(open('places.txt'))+['Frankfurt 50.107 8.663\n','Prague 50.08 14.43\n','Berlin 52.52 13.40\n']:
    n,a,b=l.split();a=float(a);b=float(b);t=int(np.argmin((la-a)**2+((lo-b)*.64)**2));s=ts[to[t]:to[t+1]];w=tw[to[t]:to[t+1]]
    D[n]={'tile':t,'homes':[{'r':int(r),'stations':(num[s[part[s]==r]]-off[r]).tolist(),'seconds':w[part[s]==r].tolist()} for r in dict.fromkeys(part[s].tolist())],'at':[round(la[t]*1e5),round(lo[t]*1e5)],'view':[round((a-2)*1e5),round((a+2)*1e5),round((b-4)*1e5),round((b+4)*1e5)]}
L=[]
import sys
for q in json.load(open(sys.argv[1]))['lists'][0]['places']:
    a,b=q['latitude'],q['longitude'];t=int(np.argmin((la-a)**2+((lo-b)*.64)**2));s=ts[to[t]:to[t+1]];w=tw[to[t]:to[t+1]]
    L.append({'weight':q.get('weight',1),'at':[round(la[t]*1e5),round(lo[t]*1e5)],'homes':[{'r':int(r),'stations':(num[s[part[s]==r]]-off[r]).tolist(),'seconds':w[part[s]==r].tolist()} for r in dict.fromkeys(part[s].tolist())]})
D['list']=L # argument: web/lists.json
json.dump(D,open('homes.json','w'))
