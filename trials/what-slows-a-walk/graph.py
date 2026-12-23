"""Path network of an area from an OpenStreetMap extract, with traffic lights, bridges and tunnels.
  graph.py <extract.osm.pbf> <out.npz> <south,west,north,east>   (needs osmium)"""
import osmium,numpy as np,sys,pickle
src,out,box=sys.argv[1],sys.argv[2],[float(x) for x in sys.argv[3].split(',')]
NO={'motorway','motorway_link','trunk','trunk_link','construction','proposed','raceway','abandoned','platform_edge','razed'}
sig={};E=[];pos={};flat=[]
class N(osmium.SimpleHandler):
    def node(s,n):
        t=n.tags
        if t.get('highway')=='traffic_signals':sig[n.id]=2 if t.get('crossing')!='traffic_signals' else 1
        if t.get('crossing')=='traffic_signals' or t.get('crossing:signals')=='yes':sig[n.id]=1
class W(osmium.SimpleHandler):
    def way(s,w):
        h=w.tags.get('highway')
        if not h or h in NO or w.tags.get('foot') in('no','private') or (w.tags.get('access') in('no','private') and w.tags.get('foot') not in('yes','designated')) or w.tags.get('area')=='yes':return
        if h=='cycleway' and w.tags.get('foot') not in('yes','designated'):return
        p=None
        for n in w.nodes:
            if not n.location.valid() or not(box[0]<n.lat<box[2] and box[1]<n.lon<box[3]):p=None;continue
            pos[n.ref]=(n.lat,n.lon)
            if p is not None:E.append((p,n.ref));flat.append(w.tags.get('bridge','no')!='no' or w.tags.get('tunnel','no')!='no')
            p=n.ref
N().apply_file(src);W().apply_file(src,locations=True)
ids=np.fromiter(pos,np.int64);o=np.argsort(ids);ids=ids[o];ll=np.array(list(pos.values()))[o];e=np.searchsorted(ids,np.array(E));kind=np.array([sig.get(int(i),0) for i in ids],np.int8)
np.savez(out,ll=ll,e=e,kind=kind,flat=np.array(flat));print(len(ids),len(e),np.bincount(kind,minlength=3))
