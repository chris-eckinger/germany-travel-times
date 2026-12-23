import os
import osmium,pickle
P=os.environ['WORK']+'/fer/'
ways=[];rels=[];need=set()
for o in osmium.FileProcessor(P+'de.pbf',osmium.osm.WAY|osmium.osm.RELATION).with_filter(osmium.filter.TagFilter(('route','ferry'))):
    t={x.k:x.v for x in o.tags}
    if o.is_way(): r=[n.ref for n in o.nodes];ways.append((o.id,t,r));need.update(r)
    else: rels.append((o.id,t,[(m.type,m.ref,m.role) for m in o.members]))
loc={}
for o in osmium.FileProcessor(P+'de.pbf',osmium.osm.NODE).with_filter(osmium.filter.IdFilter(need)):
    loc[o.id]=(o.location.lat,o.location.lon,{x.k:x.v for x in o.tags})
pickle.dump((ways,rels,loc),open(P+'fer.pkl','wb'));print(len(ways),'ways',len(rels),'relations',len(loc),'points')
