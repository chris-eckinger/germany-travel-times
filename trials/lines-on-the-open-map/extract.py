"""Bus and tram lines with their stops, and towns with residents, out of a map extract: extract.py <file.osm.pbf> <result.json>
Reads the file three times and keeps only what is needed. Map data (c) OpenStreetMap contributors, ODbL."""
import sys,json,osmium as o
f,out=sys.argv[1:3];R=[];need=set()
for r in o.FileProcessor(f,o.osm.RELATION).with_filter(o.filter.TagFilter(*[('route',k) for k in('bus','trolleybus','tram')])):
    if r.tags.get('type')!='route':continue
    m=[(x.ref,x.role) for x in r.members if x.type=='n'];g={k:r.tags[k] for k in('route','ref','name','operator','network','state','on_demand','service','bus','from','to') if k in r.tags}
    W=[x.ref for x in r.members if x.type=='w' and x.role.startswith('platform')]
    R.append([r.id,g,m,W]);need|={x for x,_ in m}
print('relations',len(R),'nodes',len(need),flush=True)
P={};T=[]
for n in o.FileProcessor(f,o.osm.NODE).with_filter(o.filter.IdFilter(need)):P[n.id]=(round(n.lat,6),round(n.lon,6))
for n in o.FileProcessor(f,o.osm.NODE).with_filter(o.filter.TagFilter(('place','city'),('place','town'),('place','village'))):
    q=''.join(c for c in n.tags.get('population','').split(';')[0] if c.isdigit())
    if 'name' in n.tags:T.append([n.tags['name'],n.tags['place'],int(q or 0),round(n.lat,5),round(n.lon,5)])
json.dump({'lines':[[i,g,[P[x] for x,_ in m if x in P],len(W)] for i,g,m,W in R],'towns':T},open(out,'w'),ensure_ascii=False);print('stops placed',len(P),'towns',len(T))
