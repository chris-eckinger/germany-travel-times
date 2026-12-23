"""Draws 60 stations with S-Bahn or underground in five cities and asks an Overpass server for paths and platforms around them: pick.py <folder of prep.py> <result>"""
import sys,os,json,urllib.request,urllib.parse,numpy as np
sys.path.insert(0,os.environ.get('GAPS') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','planned-changes'))
import gaps
s,t,T,a,b,dep,arr,fl=gaps.load('germany');la,lo=s['latitude_e7']/1e7,s['longitude_e7']/1e7
u=np.zeros(len(la),int);np.add.at(u,a[t['trip_mode'][T]==1],1);r=np.random.default_rng(3);S=[]
for n,y,x in(('Berlin',52.515,13.39),('Hamburg',53.555,10.0),('Munich',48.14,11.565),('Nuremberg',49.45,11.075),('Frankfurt',50.115,8.68)):
    k=np.flatnonzero((np.hypot((la-y)*111.2,(lo-x)*111.2*np.cos(np.radians(y)))<6)&(u>=100));k=np.sort(r.permutation(k)[:12]);S+=[(n,int(i),float(la[i]),float(lo[i]),int(u[i])) for i in k];print(n,len(k))
q='[out:json][timeout:170];('+''.join(f'way(around:400,{y:.6f},{x:.6f})[highway];way(around:250,{y:.6f},{x:.6f})[railway=platform];way(around:250,{y:.6f},{x:.6f})[public_transport=platform];node(around:250,{y:.6f},{x:.6f})[railway=subway_entrance];rel(around:250,{y:.6f},{x:.6f})[public_transport=platform];' for _,_,y,x,_ in S)+');out body;>;out skel qt;'
json.dump(S,open(sys.argv[1]+'/st.json','w'))
R=urllib.request.Request(sys.argv[2],urllib.parse.urlencode({'data':q}).encode(),{'User-Agent':'osm-study/1.0'})
d=urllib.request.urlopen(R,timeout=110).read();open(sys.argv[1]+'/osm.json','wb').write(d);print(len(d))
