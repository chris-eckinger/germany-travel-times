"""Does the page ever stop by itself in WebKit, and how often does a long list come back from the storage? Counts over many visits:
  python3 -I checks/site/webkit_visits_check.py <prepared docs folder> [rounds=5] [places=14]
Each round is a new browser: a first visit and two reloads. Exit code 1 if a visit stopped or did not finish. Run it with nothing else heavy going on, and on the
live version too: WebKit fails now and then by itself. Needs what webkit_browser.py and webkit_window.py name."""
import json, os, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from webkit_browser import Window, serve

STATE = """const g = globalThis.germanyTravelTimes, map = g && g.regionMap; if (!g || !g.state || !map) return { ready: false };
return { ready: g.isReady(), done: g.isComplete() && g.countedPlaces() === g.state.places.length && document.body.dataset.busy === "no", failure: map.state.failure, searched: map.isSearchReady() };"""
folder = sys.argv[1]; options = dict(one.split("=") for one in sys.argv[2:]); rounds, length = int(options.get("rounds", 5)), int(options.get("places", 14))
places = next(one["places"] for one in json.load(open(folder + "/lists.json"))["lists"] if len(one["places"]) == length)
kept = json.dumps({"places": [{"identifierText": "", "name": one["name"], "weight": 1, "point": one.get("point") or [round(one["latitude"] * 1e7), round(one["longitude"] * 1e7)]} for one in places], "lists": [], "direction": "from", "kindOfDay": "weekday"})
base, stopped, returned = serve(folder), 0, 0
for number in range(rounds):
    browser = Window(*((390, 844) if length < 20 else (1366, 900)), STATE)
    try:
        browser.go(base + "privacy.html"); browser.run(f"localStorage.setItem('travel-times-v1', {json.dumps(kept)})"); browser.go(base)
        for visit in range(3):
            began = time.time(); seen = browser.until(lambda s: s["ready"] and (s["done"] or s["failure"]), 300); bad = bool(seen.get("failure") or seen.get("late")); stopped += bad; returned += visit > 0 and not bad and not seen["searched"]
            print(f"round {number + 1}, visit {visit + 1}: {time.time() - began + 1.5:.1f} s,", "from the storage" if not seen.get("searched") else "calculated", seen.get("failure") or ("NOT FINISHED" if seen.get("late") else ""), flush=True)
            time.sleep(6)
            if visit < 2: browser.reload()
    except Exception as error: stopped += 1; print(f"round {number + 1}: {error}", flush=True)
    finally: browser.close()
print(f"{stopped} of {3 * rounds} visits stopped; {returned} of {2 * rounds} reloads came from the storage"); sys.exit(1 if stopped else 0)
