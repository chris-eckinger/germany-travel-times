"""The net for Safari (NET in prototype/launch.py) in a real WebKit:  python3 -I checks/site/webkit_net_check.py <prepared docs folder> [address of a public page]
A real crash cannot be tried: the driver ends its session with the page's process; a planted mark stands for it.
Needs, on Ubuntu 24.04: apt-get install webkit2gtk-driver libwebkit2gtk-4.1-0 xvfb"""
import functools, http.server, json, os, signal, subprocess, sys, tempfile, threading, time, urllib.error, urllib.request

MINIBROWSER = "/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser"
PLACES = [("Berlin", 52.525, 13.369, 3), ("Hamburg", 53.553, 10.006, 1), ("Cologne", 50.943, 6.958, 2)]
KEPT = json.dumps({"places": [{"identifierText": "", "name": name, "weight": weight, "point": [round(north * 1e7), round(east * 1e7)]} for name, north, east, weight in PLACES], "lists": [], "direction": "to", "kindOfDay": "saturday"})
STATE = """const g = globalThis.germanyTravelTimes, note = document.getElementById("stoppedNote"), box = note && note.getBoundingClientRect(), s = (key) => sessionStorage.getItem("travel-times-v1-" + key);
return { classic: location.pathname.endsWith("/classic/"), address: location.search + location.hash, busy: document.body ? document.body.dataset.busy : "", mark: s("calculating"), stopped: s("stopped"), old: localStorage.getItem("germany-travel-times-v1"),
  note: Boolean(note && !note.hidden && box.width > 0 && note.contains(document.elementFromPoint(box.left + 15, box.top + 10))), ready: Boolean(g && g.state), places: g && g.state ? g.state.places.map((place) => place.name + " " + place.weight) : [], direction: g && g.state && g.state.direction,
  day: g && g.state && g.state.kindOfDay, coloured: g && g.regionMap && g.regionMap.drawn() ? g.regionMap.drawn().coloured : 0, done: Boolean(g && g.isComplete && g.countedPlaces && g.isComplete() && g.countedPlaces() === g.state.places.length && g.state.places.length), failure: g && g.regionMap ? g.regionMap.state.failure : "" };"""
failed = count = 0


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *parts): pass


def check(name, passed, detail=""):
    global failed, count
    count += 1; failed += not passed; print("ok     " if passed else "FAILED ", name, "" if passed and not detail else json.dumps(detail)[:700], flush=True)


def children_of(root):
    found, waiting, parents = [], [root], {}
    for entry in filter(str.isdigit, os.listdir("/proc")):
        try: parents.setdefault(int(open(f"/proc/{entry}/stat").read().rsplit(")", 1)[1].split()[1]), []).append(int(entry))
        except OSError: pass
    while waiting: one = waiting.pop(); found.append(one); waiting += parents.get(one, [])
    return found


class Browser:
    def __init__(self, port):
        self.home = tempfile.mkdtemp(); read, write = os.pipe()
        self.screen = subprocess.Popen(["Xvfb", "-displayfd", str(write), "-screen", "0", "1500x1000x24"], pass_fds=[write], stderr=subprocess.DEVNULL); os.close(write)
        display = os.fdopen(read).readline().strip(); self.port = port
        self.driver = subprocess.Popen(["WebKitWebDriver", f"--port={port}"], env=dict(os.environ, DISPLAY=":" + display, GDK_BACKEND="x11", HOME=self.home, XDG_RUNTIME_DIR=self.home, LIBGL_ALWAYS_SOFTWARE="1", NO_AT_BRIDGE="1", no_proxy="127.0.0.1,localhost"), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(1.5); answer = self.call("POST", "/session", {"capabilities": {"alwaysMatch": {"webkitgtk:browserOptions": {"binary": MINIBROWSER, "args": ["--automation", *(["--proxy=" + os.environ["HTTPS_PROXY"], "--ignore-host=127.0.0.1"] if public and os.environ.get("HTTPS_PROXY") else [])]}}}}); self.at = "/session/" + answer["sessionId"]

    def call(self, method, path, body=None):
        request = urllib.request.Request(f"http://127.0.0.1:{self.port}{path}", None if body is None else json.dumps(body).encode(), {"Content-Type": "application/json"}, method=method)
        try: return json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(request, timeout=120))["value"]
        except urllib.error.HTTPError as error: raise RuntimeError(error.read().decode()[:300]) from None

    def run(self, script): return self.call("POST", self.at + "/execute/sync", {"script": script, "args": []})
    def go(self, address): self.call("POST", self.at + "/url", {"url": address})
    def reload(self): self.call("POST", self.at + "/refresh", {})
    def now(self): return self.run(STATE)

    def until(self, test, seconds=240):
        began = time.time(); state = {}
        while time.time() - began < seconds:
            try:
                state = self.now()
                if test(state): return state
            except RuntimeError as error: state = {"error": str(error)}
            time.sleep(0.1)
        return dict(state, late=True)

    def close(self):
        for process in children_of(self.driver.pid)[::-1]:
            try: os.kill(process, signal.SIGTERM)
            except OSError: pass
        self.screen.terminate()


public = len(sys.argv) > 2
if public: base = sys.argv[2]
else:
    folder = tempfile.mkdtemp(); os.symlink(os.path.abspath(sys.argv[1]), folder + "/site")
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=folder)); threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}/site/"
browser = Browser(20321)
try:
    browser.go(base + "privacy.html"); browser.run(f"localStorage.setItem('travel-times-v1', {json.dumps(KEPT)}); localStorage.setItem('germany-travel-times-v1', '{{\"places\":[],\"lists\":[]}}')")
    names = [f"{name} {weight}" for name, _, _, weight in PLACES]
    browser.go(base); seen = browser.until(lambda s: s["mark"], 60); check("Safari's engine gets the new page, and the mark is there while it calculates", seen["mark"] == "1" and not seen["classic"], seen)
    gaps, coloured = [], 0          # the first colours come long before the end: the mark has to stand until then
    def watch(state):
        global coloured
        if state["ready"] and state["places"] and not state["done"]:
            coloured += state["coloured"] > 0
            if not state["mark"]: gaps.append(state)
        return state["done"] and state["busy"] == "no"
    seen = browser.until(watch); check("the mark stands without a gap until all is done, also once there are colours", not gaps and coloured, {"with colours": coloured, "gaps": len(gaps), "first gap": gaps[:1]}); check("a normal visit: finished, no failure, the mark is gone", seen["done"] and not seen["failure"] and not seen["mark"] and not seen["classic"], seen)
    browser.reload(); seen = browser.until(lambda s: s["done"]); check("a reload after it stays on the new page", seen["done"] and not seen["classic"])
    other = "const button = document.querySelector('[data-value=\"weekday\"]'); if (button) button.click(); return Boolean(button)"
    pressed = browser.run(other); seen = browser.until(lambda s: s["mark"], 30); check("another day calculates again", pressed and seen["mark"] == "1", seen)
    browser.reload(); seen = browser.until(lambda s: s["ready"], 60); check("a reload while calculating stays on the new page", not seen["classic"] and not seen.get("late"), seen)
    seen = browser.until(lambda s: s["done"] and s["busy"] == "no"); check("and it finishes", seen["done"] and seen["day"] == "weekday", seen)
    browser.run("document.querySelector('[data-value=\"friday\"]').click()"); browser.until(lambda s: s["mark"], 30); browser.go(base + "privacy.html"); check("leaving while it calculates takes the mark away", not browser.now()["mark"])
    browser.go(base); browser.until(lambda s: s["done"] and s["busy"] == "no")
    plant = "sessionStorage.setItem('travel-times-v1-calculating', '1')"
    browser.go(base + "privacy.html"); browser.run(plant); browser.go(base + "?x=1")
    seen = browser.until(lambda s: s["classic"] and s["ready"] and s["places"] and s["note"]); check("a planted mark: the previous version, its line on top, places, weights and direction there", seen["classic"] and seen["note"] and seen["places"] == names and seen["direction"] == "to" and not seen["mark"] and seen["address"].startswith("?x=1"), seen)
    browser.run("document.querySelector('#stoppedNote a').click()"); seen = browser.until(lambda s: not s["classic"] and s["ready"] and s["places"]); check("the link leads back to the new page with the places, and new=1 is out of the address", not seen["classic"] and seen["places"] == names and "new=1" not in seen["address"] and not seen["stopped"], seen)
    seen = browser.until(lambda s: s["done"] and s["busy"] == "no"); check("which calculates", seen["done"] and not seen["mark"], seen)
    browser.go(base + "privacy.html"); browser.run("localStorage.clear(); " + plant); browser.go(base + "#list=esn-east&direction=to&day=sunday")
    seen = browser.until(lambda s: s["classic"] and len(s["places"]) == 8); check("a link with a list survives the way over", seen["classic"] and seen["note"] and len(seen["places"]) == 8 and seen["direction"] == "to" and seen["day"] == "sunday", seen)
    browser.run("document.querySelector('#stoppedNote a').click()"); seen = browser.until(lambda s: not s["classic"] and len(s["places"]) == 8); check("and the way back", not seen["classic"] and len(seen["places"]) == 8 and "list=esn-east" in seen["address"] and "new=1" not in seen["address"], seen)
finally: browser.close()
print("FAILED" if failed else "PASSED", count - failed, "of", count); sys.exit(1 if failed else 0)
