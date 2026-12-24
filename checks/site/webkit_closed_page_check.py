"""Ends the page of a real WebKit in the middle of a calculation, as an iPhone does that has no memory left, and loads it again as Safari does:
  python3 -I checks/site/webkit_closed_page_check.py <folder with the packed page, web/startguard.js in its index.html> [width] [rounds]
First once (the careful way, then a visit as always), then twice in a row (the previous version). Needs what webkit_browser.py and webkit_window.py name."""
import json, os, re, signal, sys, time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from webkit_browser import Window, children_of, serve

folder, width, rounds = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 390, int(sys.argv[3]) if len(sys.argv) > 3 else 1
html = open(folder + "/index.html").read(); KEY = re.search(r'\bKEY = "([^"]+)"', html)[1]
STATE = """const g = globalThis.germanyTravelTimes, map = g && g.regionMap, key = "%s"; return { at: location.pathname, mode: globalThis.startMode || null, mark: sessionStorage.getItem(key + "-calculating"), kept: JSON.parse(localStorage.getItem(key + "-careful") || "null"),
places: (JSON.parse(localStorage.getItem(key) || "{}").places || []).length, note: (document.getElementById("startNote") || {}).textContent || "", searching: Boolean(map && map.state.searching), width: innerWidth,
done: Boolean(g && g.isReady() && g.isComplete() && g.countedPlaces() === 3 && !map.searchesLeft()) };""" % KEY
places = json.dumps({"places": [{"identifierText": "", "name": name, "weight": 1, "point": point} for name, point in (("Berlin", [525250000, 133690000]), ("Hamburg", [535530000, 100060000]), ("Munich", [481370000, 115750000]))]})
base, wrong = serve(folder), 0


def check(name, passed, detail):
    global wrong
    wrong += not passed; print(("ok      " if passed else "FAILED  ") + name + ": " + json.dumps(detail), flush=True)


def end_page(browser):
    pages = [one for one in children_of(browser.driver.pid) if "WebKitWebProces" in open(f"/proc/{one}/comm").read()]
    for one in pages: os.kill(one, signal.SIGKILL)
    told = json.loads(browser.driver.stdout.readline()); assert "crashed" in told, told
    browser.reload()


for number in range(rounds):
    for twice in (False, True):
        browser = Window(width, 844, STATE)
        try:
            browser.go(base + "lists.json"); browser.run(f"localStorage.setItem('{KEY}', {json.dumps(places)})"); browser.go(base)
            seen = browser.until(lambda s: s.get("mark") and s.get("searching"), 60); check("the first visit calculates", not seen.get("late") and not seen["mode"]["isCareful"], seen)
            time.sleep(2); end_page(browser)
            seen = browser.until(lambda s: s.get("mark") and s.get("searching"), 60)
            check("after the page was ended: the careful way, all places, one sentence", not seen.get("late") and seen["mode"]["isCareful"] and seen["places"] == 3 and seen["note"] != "" and "classic" not in seen["at"], seen)
            if twice:
                time.sleep(2); end_page(browser); seen = browser.until(lambda s: "classic" in s.get("at", ""), 15); check("ended again: the previous version", not seen.get("late"), seen)
            else:
                began = time.time(); seen = browser.until(lambda s: s.get("done"), 150); check(f"it finishes, after {time.time() - began:.0f} s", not seen.get("late"), seen)
                time.sleep(7); browser.reload(); seen = browser.until(lambda s: s.get("mode") and s.get("done"), 60); check("the next visit is as always", not seen.get("late") and not seen["mode"]["isCareful"], seen)
        except Exception as error: check("the round goes through", False, str(error)[:300])
        finally: browser.close()
print("PASSED" if not wrong else f"{wrong} FAILED"); sys.exit(1 if wrong else 0)
