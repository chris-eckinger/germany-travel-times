"""Little room for what is kept, in WebKit: the older search loses its far regions, is shown again without a search, and is searched again only when the map
moves elsewhere, with the same minutes as in a browser that kept nothing.   python3 -I webkit_room_check.py <folder with trial/ and vendor/, 42 MB of room>"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from webkit_browser import Window, serve
STATE = """const g = globalThis.germanyTravelTimes, map = g && g.regionMap; if (!g || !g.state || !map) return { ready: false };
return { ready: g.isReady(), done: g.isComplete() && g.state.places.length === 1 && g.countedPlaces() === 1 && document.body.dataset.busy === "no", failure: map.state.failure, searched: map.state.searchSeconds.length, left: map.searchesLeft() };"""
DIGEST = """const map = globalThis.germanyTravelTimes.regionMap; let sum = 0, tiles = 0;
for (const [region, name] of map.chunksInView()) for (const own of map.chunks.get(region)[name].minutes.values()) { tiles += own.length; for (let at = 0; at < own.length; at++) sum = (sum * 31 + own[at] + region) % 4294967291; }
return [tiles, sum];"""
BERLIN, HAMBURG = [525250000, 133690000], [535530000, 100060000]
base = serve(sys.argv[1]) + "trial/"
def visit(browser, point, name, view):
    kept = json.dumps({"places": [{"identifierText": "", "name": name, "weight": 1, "point": point}], "lists": [], "direction": "from", "kindOfDay": "weekday"})
    browser.go(base + "privacy.html"); browser.run(f"localStorage.setItem('travel-times-trial-v1', {json.dumps(kept)})"); browser.go(base)
    began = time.time(); ready = lambda s: s["ready"] and (s["done"] or s["failure"]); browser.until(ready, 200)
    first = browser.now()["searched"]
    if view: browser.run(f"globalThis.germanyTravelTimes.map.jumpTo({json.dumps(view)})")
    time.sleep(1); seen = browser.until(ready, 200); took = time.time() - began
    browser.until(lambda s: not s["left"], 60); digest = browser.run(DIGEST); time.sleep(12)
    print(name, view, first, f"{took:.1f} s", seen, digest, flush=True); return seen, digest
NORTH, SOUTH = None, {"center": [19, 47.5], "zoom": 8}        # the view the page opens with, and Budapest
one = Window(390, 844, STATE)
try: visit(one, BERLIN, "Berlin", NORTH); visit(one, HAMBURG, "Hamburg", NORTH); again = visit(one, BERLIN, "Berlin", NORTH); south = visit(one, BERLIN, "Berlin", SOUTH)
finally: one.close()
results = []
for view in (NORTH, SOUTH):
    fresh = Window(390, 844, STATE)
    try: results.append(visit(fresh, BERLIN, "Berlin, nothing kept", view))
    finally: fresh.close()
assert all(digest[0] > 0 for _, digest in [again, south, *results]), "nothing compared"
print("searches of the older one shown again, and with the map elsewhere:", again[0]["searched"], south[0]["searched"])
print("same minutes:", again[1] == results[0][1], south[1] == results[1][1]); sys.exit(0 if again[0]["searched"] == 0 and south[0]["searched"] == 1 and again[1] == results[0][1] and south[1] == results[1][1] else 1)
