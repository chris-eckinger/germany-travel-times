"""Long lists in a real WebKit:  python3 -I checks/site/webkit_long_lists_check.py <prepared docs folder> [address of a public page]
The longest ready-made list at laptop size, To and From pressed while it is worked out, and one of 14 places at phone size: does each finish, and does it
come back after a reload from what the browser kept, without a search and with the same values? Prints the times."""
import json, os, sys, time, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from webkit_browser import Window, serve

# the exact values and the raw sums on a grid over the view, and what is known about the search
STATE = """const g = globalThis.germanyTravelTimes, map = g && g.regionMap; if (!g || !g.state || !map) return { ready: false, address: location.href };
const d = map.drawn();
return { ready: g.isReady(), places: g.state.places.length, direction: g.state.direction, counted: g.countedPlaces(), done: g.isComplete() && g.countedPlaces() === g.state.places.length && document.body.dataset.busy === "no",
  failure: map.state.failure, searched: map.isSearchReady(), coloured: d ? d.coloured : 0, drawn: d ? d.count : 0, isPhone: map.limits.isPhone, width: innerWidth, height: innerHeight, line: document.querySelector("#statusLine").textContent,
  mark: sessionStorage.getItem("travel-times-v1-calculating"), classic: location.pathname.endsWith("/classic/"), errors: globalThis.wrongs || [] };"""
VALUES = """const g = germanyTravelTimes, box = g.map.getBounds(), shares = g.shares(), found = [];
for (let i = 1; i < 60; i++) for (let j = 1; j < 60; j++) { const tile = g.tileAtPoint(box.getSouth() + (box.getNorth() - box.getSouth()) * i / 60, box.getWest() + (box.getEast() - box.getWest()) * j / 60);
  if (tile === null || tile === undefined || tile < 0) continue; const value = g.valueOfTile(tile), sum = g.regionMap.valueForShares(tile, shares); if (Number.isFinite(value)) found.push([tile, value, Number.isFinite(sum) ? sum : null]); }
return found;"""
LISTEN = "globalThis.wrongs = []; addEventListener('error', (e) => wrongs.push(e.message)); addEventListener('unhandledrejection', (e) => wrongs.push(String(e.reason)))"
KEPT = "const found = []; for (const name of await caches.keys()) for (const one of await (await caches.open(name)).keys()) if (decodeURIComponent(one.url).includes('list|')) found.push(one.url); return found.length;"
failed = count = 0


def check(name, passed, detail=""):
    global failed, count
    count += 1; failed += not passed; print("ok     " if passed else "FAILED ", name, "" if passed and not detail else json.dumps(detail)[:700], flush=True)


public = len(sys.argv) > 2
base = sys.argv[2] if public else serve(sys.argv[1])
if public: lists = json.load(urllib.request.urlopen(base + "lists.json"))["lists"]
else: lists = json.load(open(os.path.join(sys.argv[1], "lists.json")))["lists"]
wanted = [("laptop", 49, (1366, 900), True), ("phone", 14, (390, 844), False)]
for size, length, (width, height), turns in wanted:
    places = next(one["places"] for one in lists if len(one["places"]) == length)
    kept = json.dumps({"places": [{"identifierText": "", "name": one["name"], "weight": one.get("weight", 1), "point": one.get("point") or [round(one["latitude"] * 1e7), round(one["longitude"] * 1e7)]} for one in places], "lists": [], "direction": "from", "kindOfDay": "weekday"})
    browser = Window(width, height, STATE); name = f"{size}, {length} places:"
    try:
        browser.go(base + "privacy.html"); browser.run(f"localStorage.setItem('travel-times-v1', {json.dumps(kept)})")
        browser.go(base); began = time.time(); browser.run(LISTEN)
        seen = browser.until(lambda s: s["ready"] and s["coloured"] > 0, 180); print(f"         first colours after {time.time() - began:.1f} s", {key: seen.get(key) for key in ("width", "height", "isPhone", "places", "searched")}, flush=True)
        if turns:
            time.sleep(5); before = browser.now(); began = time.time()
            for direction, pause in (("to", 1.2), ("from", 0)): browser.run(f"document.querySelector('#directionSwitch button[data-value=\"{direction}\"]').click()"); time.sleep(pause)
            check(f"{name} it was still being worked out when To was pressed", not before["done"], {key: before[key] for key in ("counted", "done", "line")})
        gaps = []
        def watch(state):
            if state["ready"] and not state["done"] and not state["mark"]: gaps.append(state)
            return state["ready"] and state["done"]
        seen = browser.until(watch, 600); took = time.time() - began
        check(f"{name} finishes", seen.get("done") and seen["places"] == length and seen["direction"] == "from" and not seen["failure"] and not seen["errors"] and not seen["classic"], dict(seen, seconds=round(took, 1), withoutMark=len(gaps)))
        time.sleep(8); first = browser.run(VALUES); entries = browser.run(KEPT)
        check(f"{name} the list lies in the browser's storage", isinstance(entries, int) and entries > 0, entries)
        browser.reload(); began = time.time(); browser.run(LISTEN); seen = browser.until(lambda s: s["ready"] and s["done"], 600); took = time.time() - began
        check(f"{name} comes back after a reload without a search", seen.get("done") and seen["counted"] == length and not seen["searched"] and not seen["failure"] and not seen["errors"], dict(seen, seconds=round(took, 1)))
        time.sleep(2); second = browser.run(VALUES)
        one, two = ({tile: value for tile, value, _ in values} for values in (first, second)); both = one.keys() & two.keys()      # the view can move by a pixel; the first are what the colours were made of, in single precision
        wrong = [(tile, one[tile], two[tile]) for tile in both if abs(one[tile] - two[tile]) > 0.001]
        check(f"{name} with the same values", len(both) > 100 and not wrong, {"tiles in both": len(both), "different": wrong[:3]})
    except Exception as error: check(f"{name} runs through", False, str(error))
    finally: browser.close()
print("FAILED" if failed else "PASSED", count - failed, "of", count); sys.exit(1 if failed else 0)
