# the values of "Leave at" (or arriving) in this browser, for a grid of tiles, each visit in the same browser: python3 wkvalues.py <engine> W H folder firefox geckodriver pictures <out.json> <visits> <timeIs>
import json,sys
s=open(__file__.replace("wkvalues","seq2live")).read(); i=s.index("def case(")
exec(compile(s[:i],"head","exec"))
out,visits,when=sys.argv[8],int(sys.argv[9]),sys.argv[10]; VIEWS=[[8.9,50.6,8],[8.26,50.0,11],[9.9,51.5,10],[8.68,50.1,11]]
WARN="globalThis.__w=[];globalThis.__r=[];{const W=Worker;globalThis.Worker=class extends W{constructor(...a){super(...a);this.addEventListener('message',e=>{if(e.data&&e.data.type==='recorder'){e.stopImmediatePropagation();__r.push(JSON.stringify(e.data))}})}}}for(const k of['warn','error']){const o=console[k];console[k]=(...a)=>{__w.push(a.map(String).join(' ').slice(0,160));o.apply(console,a)}}"
names=["Mainz","Kassel","Göttingen"]; got=[]
call("POST", at + "/window/rect", {"width": W, "height": H}); call("POST", at+"/url", {"url":BASE}); until(READY)
run("localStorage.setItem('travel-times-v1',arguments[0])", json.dumps({"places":[{"identifierText":"","name":n,"weight":1,"point":P[n]} for n in names],"direction":"from","kindOfDay":"sunday","timeIs":when,"when":{"hours":list(range(6,21))}}))
for v in range(visits):
    call("POST", at+"/url", {"url":BASE+"?v%d"%v}); run(WARN); until(READY); o={}
    for lo,la,z in VIEWS:
        run("germanyTravelTimes.map.jumpTo({center:[arguments[0],arguments[1]],zoom:arguments[2]})",lo,la,z); time.sleep(1); until(DONE,100); time.sleep(1)
        o.update(run("const g=germanyTravelTimes,o={},m=g.map.getBounds();for(let i=1;i<12;i++)for(let j=1;j<9;j++){const x=m.getWest()+(m.getEast()-m.getWest())*i/12,y=m.getSouth()+(m.getNorth()-m.getSouth())*j/9,t=g.tileAtPoint(y,x);if(t==null)continue;for(const w of g.wantedNow()){const h=g.regionMap.hoursAt(w.key,t);if(h)o[w.name+'/'+t]=Array.from(h)}}return o"))
    print(engine,when,"visit",v,"values",len(o),"short lists",run("const r=[...new Set(__r)].map(JSON.parse).filter(x=>x.short);return r.length+' regions '+[...new Set(r.map(x=>x.region+x.cls))].join()"),"| warnings",run("return [...new Set(__w)].join(' ; ').slice(0,200)"),flush=True); got.append(o)
json.dump(got,open(out,"w"))
try: call("DELETE", at)
except Exception: pass
drv.terminate(); X.terminate()
