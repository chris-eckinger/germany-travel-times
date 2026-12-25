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
try:
    ready_rect = call("POST", at + "/window/rect", {"width": W, "height": H}); print(engine, call("GET", at + "/window/rect"), run("return innerWidth+' x '+innerHeight+' '+navigator.userAgent.slice(-60)"))
    t0 = time.time(); call("POST", at + "/url", {"url": BASE}); print("ready", until(READY)); run("globalThis.__e=[];addEventListener('error',e=>__e.push(e.message));addEventListener('unhandledrejection',e=>__e.push(String(e.reason)))"); time.sleep(5); shot("1")
    print("inner", run("return innerWidth+' x '+innerHeight"), "| legend", run("return legend.innerText.replace(/\\s+/g,' ').slice(0,80)"))
    # search: the stations of the page itself, no service outside
    for q in ("Mainz", "Kassel", "Göttingen"):
        e = call("POST", at + "/element", {"using": "css selector", "value": "#searchInput"}); call("POST", f"{at}/element/{e[E_]}/clear", {}); call("POST", f"{at}/element/{e[E_]}/click", {}); call("POST", f"{at}/element/{e[E_]}/value", {"text": q}); until("document.querySelector('#searchResults .addResult')", 15)
        x = call("POST", at + "/element", {"using": "css selector", "value": "#searchResults .addResult"}); call("POST", f"{at}/element/{x[E_]}/click", {}); time.sleep(.8)
    print("three places", until(DONE), state()); time.sleep(1); shot("2")
    xy = run("const m=germanyTravelTimes.map,r=m.getContainer().getBoundingClientRect(),x=m.project([8.674,50.584]);return [Math.round(r.left+x.x),Math.round(r.top+x.y)]")
    call("POST", at + "/actions", {"actions": [{"type": "pointer", "id": "m", "parameters": {"pointerType": "mouse"}, "actions": [{"type": "pointerMove", "duration": 50, "x": xy[0], "y": xy[1], "origin": "viewport"}, {"type": "pointerDown", "button": 0}, {"type": "pointerUp", "button": 0}]}]}); time.sleep(2); print("card", card())
    if press("^More$"): time.sleep(14); print("more", card(1200)); shot("3")
    run("document.getElementById('selectionClose').click()"); print("values", run("const g=germanyTravelTimes,t=g.tileAtPoint(50.584,8.674);return JSON.stringify(g.wantedNow().map(j=>[j.name,Array.from(g.regionMap.hoursAt(j.key,t)||[]).map(Math.round)]))")[:700])
    press("^(When\\?|Mon–Thu)"); shot("4"); press("^Arrive by$"); press("^Sunday$"); press("^Done$"); print("arrive, Sunday", until(DONE), state()); print("card title", run("return legend.innerText.split('\\n')[0]")); shot("5")
    press("^(How\\?|average)"); press("^D.Ticket only$"); press("^Done$"); print("D-Ticket", until(DONE), state())
    press("^(Which areas|whole map)"); run("const e=document.getElementById('residentsTo');e.value=5;for(const n of['input','change'])e.dispatchEvent(new Event(n,{bubbles:true}))"); shot("6"); press("^Done$"); print("filter", run("return legend.innerText.replace(/\\s+/g,' ').slice(-130)"))
    press("^(Where from|From )"); press("Lists ›$"); press("^Save these"); time.sleep(.5); press("^Save$"); print("saved", state()); shot("7"); press("^Done$")
    call("POST", at + "/refresh", {}); print("reload", until(READY), until(DONE), state()); press("^⋯$"); shot("8"); print("errors", run("return JSON.stringify(globalThis.__e||[])"))
except Exception as x: print("STOPPED", type(x).__name__, str(x)[:400]); shot("stop")
finally:
    try: call("DELETE", at)
    except Exception: pass
    drv.terminate(); X.terminate()
