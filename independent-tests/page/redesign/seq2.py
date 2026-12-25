# The new design in Firefox and in WebKit (Safari's engine), by WebDriver: python3 two_engines.py firefox|webkit <width> <height> <folder> <firefox> <geckodriver> <pictures>
import base64, http.server, json, os, subprocess, sys, tempfile, threading, time, urllib.request, urllib.error
engine, W, H, folder, firefox, gecko, shots = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), *sys.argv[4:8]
class Q(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm"}
    def __init__(s, *a): super().__init__(*a, directory=folder)
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start(); BASE = f"http://127.0.0.1:{srv.server_port}/trial/"
home = tempfile.mkdtemp(); r, w = os.pipe(); X = subprocess.Popen(["Xvfb", "-displayfd", str(w), "-screen", "0", "1600x1300x24"], pass_fds=[w], stderr=subprocess.DEVNULL); os.close(w); disp = os.fdopen(r).readline().strip()
port = 4500 + os.getpid() % 900; env = dict(os.environ, DISPLAY=":" + disp, GDK_BACKEND="x11", HOME=home, XDG_RUNTIME_DIR=home, LIBGL_ALWAYS_SOFTWARE="1", NO_AT_BRIDGE="1", no_proxy="127.0.0.1,localhost")
drv = subprocess.Popen([gecko, "--port", str(port), "--binary", firefox] if engine == "firefox" else ["WebKitWebDriver", f"--port={port}"], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(2)
def call(m, p, b=None):
    q = urllib.request.Request(f"http://127.0.0.1:{port}{p}", None if b is None else json.dumps(b).encode(), {"Content-Type": "application/json"}, method=m)
    try: return json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(q, timeout=200))["value"]
    except urllib.error.HTTPError as e: raise RuntimeError(e.read().decode()[:260]) from None
caps = {"moz:firefoxOptions": {"prefs": {"webgl.force-enabled": True, "network.proxy.type": 0}}} if engine == "firefox" else {"webkitgtk:browserOptions": {"binary": "/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser", "args": ["--automation"]}}
at = "/session/" + call("POST", "/session", {"capabilities": {"alwaysMatch": caps}})["sessionId"]
run = lambda s, *a: call("POST", at + "/execute/sync", {"script": s, "args": list(a)})
def shot(n): open(f"{shots}/{engine}-{W}-{n}.png", "wb").write(base64.b64decode(call("GET", at + "/screenshot")))
def until(s, sec=330):
    t = time.time()
    while time.time() - t < sec:
        try:
            if run("return !!(" + s + ")"): return f"{time.time()-t:.1f} s"
        except RuntimeError: pass
        time.sleep(.15)
    return "!!! NOT WITHIN %d s" % sec
E_ = "element-6066-11e4-a52e-4f735466cecf"
FIND = "const re=new RegExp(arguments[0]);return [...document.querySelectorAll('button,a,label,summary')].filter(e=>e.offsetParent&&getComputedStyle(e).visibility!=='hidden'&&re.test(e.innerText.replace(/\\s+/g,' ').trim()))[0]||null"
def press(t):
    e = run(FIND, t)
    if not e: print("   !! no button", t); return False
    try: call("POST", f"{at}/element/{e[E_]}/click", {})
    except RuntimeError as x: print("   !! press", t, str(x)[:200])
    time.sleep(.7); return True
READY = "globalThis.germanyTravelTimes&&germanyTravelTimes.isReady()"; DONE = "germanyTravelTimes.isComplete()&&!germanyTravelTimes.regionMap.searchesLeft()"
state = lambda: run("const s=germanyTravelTimes.state;return s.places.map(x=>x.name).join()+' '+s.kindOfDay+' '+s.timeIs+' '+s.ticketMode+' lists '+(s.ownLists||[]).map(l=>l.name).join()")
card = lambda n=400: run("const c=document.getElementById('selectionCard');return c.hidden?'no card':c.innerText.replace(/\\s+/g,' ').slice(0,arguments[0])", n)

P={"Kassel":[513127000,94797000],"Mainz":[500012000,82588000],"Göttingen":[515367000,99259000]}

def settle(sec,label):
    t=time.time(); why=[]
    while time.time()-t<sec:
        x=run("const g=germanyTravelTimes;return [g.isComplete(),g.regionMap.searchesLeft()]")
        if x[0] and not x[1]: break
        time.sleep(.3)
    ok=x[0] and not x[1]
    print("  ",label,"done" if ok else "NOT DONE","%.0f s"%(time.time()-t),"left",x[1],"|",run("return legend.innerText.replace(/\\s+/g,' ').replace(/≤ 30.*over 24 h/,'').slice(0,230)"),"| warnings",run("return JSON.stringify(__w)")[:500],flush=True); return ok

WARN="globalThis.__w=[];for(const k of['warn','error']){const o=console[k];console[k]=(...a)=>{__w.push(a.map(String).join(' ').slice(0,160));o.apply(console,a)}}addEventListener('error',e=>__w.push(e.message))"
def put(names,day,when): return json.dumps({"places":[{"identifierText":"","name":n,"weight":1,"point":P[n]} for n in names],"direction":"from","kindOfDay":day,"timeIs":when,"when":{"hours":list(range(6,21))}})
def case(first,how,sec):
    if how=="fresh": call("POST", at+"/url", {"url":BASE}); until(READY)
    run("localStorage.clear();localStorage.setItem('travel-times-trial-v1',arguments[0])", put(first,"sunday","leaving")) 
    call("POST", at+"/url", {"url":BASE+"?a"}); run(WARN); until(READY); settle(120,"Sunday, leave"); 
    if how=="reload":
        x=put(["Mainz"],"sunday","arriving"); run("addEventListener('pagehide',()=>localStorage.setItem('travel-times-trial-v1',"+json.dumps(x)+"))"); call("POST", at+"/url", {"url":BASE+"?b"}); run(WARN); until(READY)
    else: press("^(When\\?|Sunday)"); press("^Arrive by$"); press("^Done$")
    settle(sec,"Sunday, arrive ("+how+")"); shot("seq2-"+how)
try:
    call("POST", at + "/window/rect", {"width": W, "height": H})
    for c in json.loads(sys.argv[8]): case(*c)
except Exception as x: print("STOPPED",str(x)[:300])
finally:
    try: call("DELETE", at)
    except Exception: pass
    drv.terminate(); X.terminate()
