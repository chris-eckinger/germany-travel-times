#!/usr/bin/env python3
"""The highest memory of the page in WebKit for Linux with phone settings, step by step. The same measurement for every new state.

    python3 webkit_memory.py SITE [--path trial/] [--places 0,1,2,3] [--rounds 3] [--name "what is measured"] [--json file]

SITE is the folder of the whole site (docs); --path "" measures the page at its root. Needs, on Ubuntu 24.04: apt-get install webkit2gtk-driver libwebkit2gtk-4.1-0 xvfb
Nothing else may run on the machine meanwhile. One round takes about half a minute without a place and two minutes with places.

Steps with places: open the page (first visit, nothing kept) - Friday - Monday to Thursday again - the other direction - and back.
A figure is the proportional memory (Pss) of the page's own process. "highest" is the highest of a step, read every 0.15 s, "rest" its end.
"empty" is the same process with an empty page: browser, libraries and graphics by software, which an iPhone counts differently (README.md).
WebKit for Linux does not call itself a touch screen; the script therefore answers isPhoneDevice() (regionmap.js, before: calculations.js) with yes while serving it.
"""
import argparse, functools, http.server, json, os, re, shutil, signal, statistics, subprocess, sys, tempfile, threading, time, urllib.error, urllib.request

PLACES = [["Berlin", 525251000, 133694000], ["Hamburg", 535528000, 100067000], ["Munich", 481402000, 115600000]]
WIDTH, HEIGHT, SCALE = 390, 844, 3
ram = 1536              # megabytes the JavaScript engine is told the device has: iPhones report 1536 or 2048, and it cleans up the more eagerly the less there is
MINIBROWSERS = ["/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser", "/usr/lib/aarch64-linux-gnu/webkit2gtk-4.1/MiniBrowser"]
STATE = """const g = globalThis.germanyTravelTimes, m = g && g.regionMap;
if (g && g.calculations && g.isCombining) {             // the page of before, which calculates all tiles of the countries in use at once
  const values = g.allValues(), places = g.state.places.length, count = values ? values.length : 0;
  return { done: places ? Boolean(count) && g.isComplete() && !g.isCombining() && !g.isRefining() && g.countedPlaces() === places : Boolean(g.tiles), failure: "", phone: true, drawn: count, coloured: count, places,
    size: [innerWidth, innerHeight, devicePixelRatio].join("x") };
}
if (!m) return null; const d = m.drawn();
return { done: m.state.isDone && m.isComplete() && !m.searchesLeft(), failure: m.state.failure, phone: m.limits.isPhone, drawn: d ? d.count : 0, coloured: d ? d.coloured : 0, places: g.state.places.length,
  size: [innerWidth, innerHeight, devicePixelRatio].join("x") };"""


class Handler(http.server.SimpleHTTPRequestHandler):
    patched = 0

    def log_message(self, *parts):
        pass

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/empty.html":
            return self.answer(b"<!doctype html><title>empty</title>", "text/html")
        if path.endswith(("/regionmap.js", "/calculations.js")):
            with open(self.translate_path(path), encoding="utf-8") as file:
                text, count = re.subn(r"export const isPhoneDevice = \(\) => .*", "export const isPhoneDevice = () => true;", file.read())
            Handler.patched += count
            return self.answer(text.encode(), "text/javascript")
        super().do_GET()

    def answer(self, body, kind):
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def family(root):
    children = {}
    for entry in os.listdir("/proc"):
        if entry.isdigit():
            try:
                with open(f"/proc/{entry}/stat") as file:
                    children.setdefault(int(file.read().rsplit(")", 1)[1].split()[1]), []).append(int(entry))
            except OSError:
                pass
    found, waiting = [], [root]
    while waiting:
        one = waiting.pop()
        found.append(one)
        waiting += children.get(one, [])
    return found


def megabytes_of_page(root):
    total = 0
    for process in family(root):
        try:
            with open(f"/proc/{process}/comm") as file:
                if not file.read().startswith("WebKitWebProc"):
                    continue
            with open(f"/proc/{process}/smaps_rollup") as file:
                total += next(int(line.split()[1]) for line in file if line.startswith("Pss:")) / 1000
        except (OSError, StopIteration):
            pass
    return total


class Browser:
    def __init__(self, site):
        self.home, self.highest, self.isOpen, self.started = tempfile.mkdtemp(), 0, True, []
        self.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=site))
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        read, write = os.pipe()
        self.started.append(subprocess.Popen(["Xvfb", "-displayfd", str(write), "-screen", "0", f"{(WIDTH + 100) * SCALE}x{(HEIGHT + 160) * SCALE}x24"], pass_fds=[write], stderr=subprocess.DEVNULL))
        os.close(write)
        with os.fdopen(read) as file:
            display = file.readline().strip()
        environment = dict(os.environ, DISPLAY=":" + display, GDK_BACKEND="x11", GDK_SCALE=str(SCALE), HOME=self.home, XDG_RUNTIME_DIR=self.home, LIBGL_ALWAYS_SOFTWARE="1", NO_AT_BRIDGE="1",
                           WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS="1", no_proxy="127.0.0.1,localhost", **({"JSC_forceRAMSize": str(ram * 1024 * 1024)} if ram else {}))
        self.port = self.server.server_address[1] + 1 if self.server.server_address[1] < 65000 else 20001
        self.driver = subprocess.Popen(["WebKitWebDriver", f"--port={self.port}"], env=environment, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.started.append(self.driver)
        time.sleep(1.5)
        browser = next((path for path in MINIBROWSERS if os.path.exists(path)), None)
        if not browser:
            sys.exit("WebKit's MiniBrowser is not installed")
        session = self.call("POST", "/session", {"capabilities": {"alwaysMatch": {"webkitgtk:browserOptions": {"binary": browser, "args": ["--automation"]}}}})
        self.session, self.version = "/session/" + session["sessionId"], session["capabilities"].get("browserVersion")
        for _ in range(2):              # the window is larger than the page in it
            inner = self.run("return [innerWidth, innerHeight, outerWidth, outerHeight]")
            self.call("POST", self.session + "/window/rect", {"width": WIDTH + inner[2] - inner[0], "height": HEIGHT + inner[3] - inner[1]})
            time.sleep(0.5)
        threading.Thread(target=self.watch, daemon=True).start()

    def call(self, method, path, body=None):
        request = urllib.request.Request(f"http://127.0.0.1:{self.port}{path}", None if body is None else json.dumps(body).encode(), {"Content-Type": "application/json"}, method=method)
        try:
            with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(request, timeout=120) as answer:
                return json.load(answer)["value"]
        except urllib.error.HTTPError as error:
            raise RuntimeError(error.read().decode()[:300]) from None

    def run(self, script, *values):
        return self.call("POST", self.session + "/execute/sync", {"script": script, "args": list(values)})

    def go(self, path):
        self.call("POST", self.session + "/url", {"url": f"http://127.0.0.1:{self.server.server_address[1]}/{path}"})

    def now(self):
        return megabytes_of_page(self.driver.pid)

    def watch(self):
        while self.isOpen:
            self.highest = max(self.highest, self.now())
            time.sleep(0.15)

    def close(self):
        self.isOpen = False
        for process in family(self.driver.pid)[::-1]:
            try:
                os.kill(process, signal.SIGTERM)
            except OSError:
                pass
        for process in self.started:
            process.terminate()
            process.wait()
        self.server.shutdown()
        shutil.rmtree(self.home, ignore_errors=True)


def one_round(site, path, count):
    browser = Browser(site)
    try:
        browser.go("empty.html")
        with open(os.path.join(site, path, "settings.js"), encoding="utf-8") as file:
            key = re.search(r'storageKey: "([^"]+)"', file.read())[1]              # the trial keeps its places under another name than the page
        browser.run("localStorage.setItem(arguments[0], arguments[1])", key, json.dumps({"places": [{"identifierText": "", "name": name, "weight": 1, "point": [latitude, longitude]} for name, latitude, longitude in PLACES[:count]]}))
        time.sleep(3)
        steps, state = [("empty", browser.now(), browser.now(), 0)], {}

        def step(name, act):
            nonlocal state
            browser.highest, began = 0, time.time()
            act()
            time.sleep(1)
            while True:
                state = browser.run(STATE) or {}
                if state.get("failure"):
                    raise RuntimeError("the page says: " + state["failure"])
                if state.get("done") and state["places"] >= count and (not count or state["coloured"] == state["drawn"] > 0):
                    break
                if time.time() - began > 240:
                    raise RuntimeError(f"{name}: not finished after 240 s: {state}")
                time.sleep(0.3)
            seconds = time.time() - began
            time.sleep(12)              # packing and storing, and the browser's own cleaning
            steps.append((name, browser.highest, browser.now(), seconds))

        def press(value):
            def act():
                if not browser.run("const button = document.querySelector(`[data-value=\"${arguments[0]}\"]`); if (button) button.click(); return Boolean(button)", value):
                    raise RuntimeError("no button " + value)
            return act

        step("open", lambda: browser.go(path))
        if not state["phone"]:
            raise RuntimeError("the page does not think it is on a phone")
        if count:
            for name, value in (("Friday", "friday"), ("Mon-Thu", "weekday"), ("direction", "to"), ("back", "from")):
                step(name, press(value))
        return steps, state, browser.version
    finally:
        browser.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("site")
    parser.add_argument("--path", default="trial/")
    parser.add_argument("--places", default="0,1,2,3")
    parser.add_argument("--rounds", type=int, default=3)
    parser.add_argument("--name", default="")
    parser.add_argument("--json")
    parser.add_argument("--ram", type=int, default=ram, help="megabytes the JavaScript engine is told the device has; 0: the real figure of this machine")
    given = parser.parse_args()
    globals()["ram"] = given.ram
    results, failures = {}, 0
    for count in map(int, given.places.split(",")):
        rounds = []
        for number in range(given.rounds):
            try:
                rounds.append(one_round(given.site, given.path, count))
            except Exception as error:              # a round that breaks off is reported, not hidden
                failures += 1
                print(f"{count} places, round {number + 1}: BROKEN OFF: {error}", flush=True)
            time.sleep(1)
        if not rounds:
            continue
        state, version = rounds[-1][1:]
        print(f"\n{given.name + ', ' if given.name else ''}{count} places, WebKit {version}, told {ram or 'the real'} MB, page {state['size']}, {state['drawn']} tiles, {len(rounds)} rounds; megabytes, lowest-middle-highest of the rounds", flush=True)
        spread = lambda values: "-".join(f"{value:.0f}" for value in (min(values), statistics.median(values), max(values)))
        empty = statistics.median(steps[0][1] for steps, *_ in rounds)
        for at, (name, *_) in enumerate(rounds[0][0]):
            tops, rests, seconds = zip(*(steps[at][1:] for steps, *_ in rounds))
            print(f"  {name:10} highest {spread(tops):16} above empty {statistics.median(tops) - empty:5.0f}   rest {spread(rests):16} {statistics.median(seconds):5.1f} s", flush=True)
        overall = [max(step[1] for step in steps) for steps, *_ in rounds]
        print(f"  {'OVERALL':10} highest {spread(overall):16} above empty {statistics.median(overall) - empty:5.0f}", flush=True)
        results[count] = [steps for steps, *_ in rounds]
    if given.json:
        with open(given.json, "w") as file:
            json.dump({"name": given.name, "steps": ["name", "highest", "rest", "seconds"], "rounds": results}, file, indent=1)
    if not Handler.patched:
        sys.exit("FAILED: isPhoneDevice() was not found in regionmap.js or calculations.js, so these are not phone settings")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
