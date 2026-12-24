"""standstill_check.js in a real WebKit, the engine of Safari: a worker is made to hang for good, or its program never arrives (lost_worker_check.js), and the page has to go on by itself with the same values.
  python3 -I checks/site/webkit_standstill_check.py <folder with the packed page, vendor/ in it> [width]
Needs what webkit_browser.py and webkit_window.py name."""
import functools, http.server, json, os, re, sys, threading, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from webkit_browser import Quiet, Window

folder, width = os.path.abspath(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 390
KEY = re.search(r'storageKey: "([^"]+)"', open(folder + "/settings.js").read())[1]
TAKEN = "earlier = earlier.then(() => handle(event.data))"                      # where work is taken up; with the kind of work there
HANGS = {"tileworker.js": (TAKEN, "type"), "regionsearch.js": (TAKEN, "event.data.type"), "regionhelper.js": ("earlier = earlier.then(() => work(data))", "data.job")}
ASKS = '\nfunction hangsNow() { const asked = new XMLHttpRequest(); asked.open("GET", "/hangs?" + Math.random(), false); asked.send(); return asked.responseText === "yes"; }'
plan, wrong = {"file": None, "at": "", "left": 0, "hung": 0, "lost": None, "which": 0, "seen": 0}, 0


class Site(Quiet):
    def do_GET(self):
        path = self.path.split("?")[0]
        if plan["lost"] and path == "/" + plan["lost"]:                          # WebKit takes the program of a worker from its cache, so here nothing may be kept
            plan["seen"] += 1
            if plan["seen"] == plan["which"] + 1: time.sleep(200); return        # the first request is the page's own, ahead of the workers (index.html)
            return self.give(open(folder + path, "rb").read(), "text/javascript")
        if path == "/hangs":
            hangs = plan["left"] > 0; plan["left"] -= hangs; plan["hung"] += hangs; return self.give(b"yes" if hangs else b"no")
        if plan["file"] and path == "/" + plan["file"]:
            text, (taken, kind) = open(f"{folder}/{plan['file']}").read(), HANGS[plan["file"]]; assert text.count(taken) == 1, plan["file"] + " has changed"
            return self.give((text.replace(taken, f'({kind} === "{plan["at"]}" && hangsNow() ? earlier = new Promise(() => {{}}) : 0), {taken}') + ASKS).encode(), "text/javascript")
        super().do_GET()

    def give(self, body, kind="text/plain"):
        self.send_response(200); self.send_header("Content-Type", kind); self.send_header("Cache-Control", "no-store"); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Site, directory=folder)); threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_address[1]}/"
STATE = """const g = globalThis.germanyTravelTimes, map = g && g.regionMap; if (!map) return {}; const tiles = [[52.5, 13.4], [53.55, 10], [51.3, 12.4], [48.1, 11.6]].map(([latitude, longitude]) => g.tileAtPoint(latitude, longitude));
return { restarts: map.state.restarts || 0, failure: map.state.failure, counted: g.countedPlaces(), values: tiles.map((tile) => map.valueAt(tile, true)), note: document.getElementById("startNote").textContent, width: innerWidth,
done: Boolean(map.state.failure || (g.isReady() && g.isComplete() && g.countedPlaces() === 2 && !map.searchesLeft())) };"""
PLACES = json.dumps({"places": [{"identifierText": "", "name": name, "weight": 1, "point": point} for name, point in (("Berlin", [525250000, 133690000]), ("Hamburg", [535530000, 99930000]))]})


def check(name, passed, detail):
    global wrong
    wrong += not passed; print(("ok      " if passed else "FAILED  ") + name + ": " + json.dumps(detail), flush=True)


def visit(file=None, at="", times=0, lost=None, which=0):
    plan.update(file=file, at=at, left=times, hung=0, lost=lost, which=which, seen=0); browser = Window(width, 844, STATE)
    try:
        browser.go(base + "lists.json"); browser.run(f"localStorage.setItem('{KEY}', {json.dumps(PLACES)})"); began = time.time(); browser.go(base)
        return dict(browser.until(lambda s: s.get("done"), 150), seconds=round(time.time() - began), hung=plan["hung"])
    finally: browser.close()


calm = visit(); check("undisturbed", not calm.get("late") and not calm.get("restarts") and not calm.get("failure"), calm)
for name, file, at in (("a tile worker", "tileworker.js", "work"), ("the search", "regionsearch.js", "search"), ("a helper of the search", "regionhelper.js", "profiles")):
    seen = visit(file, at, 1); check(name + " hangs: it goes on by itself, same values", seen["hung"] == 1 and seen.get("restarts") == 1 and not seen.get("failure") and seen.get("values") == calm.get("values"), seen)
for name, file, which in (("a helper that replaces another", "regionhelper.js", 2), ("the search", "regionsearch.js", 1), ("a tile worker", "tileworker.js", 1)):
    seen = dict(visit(lost=file, which=which), requests=plan["seen"]); check(f"the program of {name} never arrives: same values", seen["requests"] > which + 1 and not seen.get("late") and not seen.get("failure") and seen.get("values") == calm.get("values"), seen)
seen = visit("regionsearch.js", "search", 1000); check("it hangs every time: the visitor is told, with a button", bool(seen.get("failure")) and "Try again" in seen["note"], seen)
print("PASSED" if not wrong else f"{wrong} FAILED"); sys.exit(1 if wrong else 0)
