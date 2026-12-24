"""A real WebKit (the engine of Safari) driven over WebDriver, for webkit_net_check.py and webkit_long_lists_check.py.
Needs, on Ubuntu 24.04: apt-get install webkit2gtk-driver libwebkit2gtk-4.1-0 xvfb"""
import http.server, json, os, signal, subprocess, tempfile, threading, time, urllib.error, urllib.request

MINIBROWSER = "/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *parts): pass


def children_of(root):
    found, waiting, parents = [], [root], {}
    for entry in filter(str.isdigit, os.listdir("/proc")):
        try: parents.setdefault(int(open(f"/proc/{entry}/stat").read().rsplit(")", 1)[1].split()[1]), []).append(int(entry))
        except OSError: pass
    while waiting: one = waiting.pop(); found.append(one); waiting += parents.get(one, [])
    return found


class Browser:
    def __init__(self, port, public=False, state="return {}"):
        self.state = state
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
    def now(self): return self.run(self.state)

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


class Window(Browser):
    """The same, but with storage that lasts over a reload (webkit_window.py), also when it is closed and opened again with the same home."""
    def __init__(self, width, height, state="return {}", home=None):
        self.state, self.home = state, home or tempfile.mkdtemp(); read, write = os.pipe()
        self.screen = subprocess.Popen(["Xvfb", "-displayfd", str(write), "-screen", "0", "1500x1000x24"], pass_fds=[write], stderr=subprocess.DEVNULL); os.close(write)
        display = os.fdopen(read).readline().strip()
        self.driver = subprocess.Popen(["/usr/bin/python3.12", os.path.join(os.path.dirname(os.path.abspath(__file__)), "webkit_window.py"), self.home, str(width), str(height)], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True,
                                       env=dict(os.environ, DISPLAY=":" + display, GDK_BACKEND="x11", HOME=self.home, XDG_RUNTIME_DIR=self.home, LIBGL_ALWAYS_SOFTWARE="1", NO_AT_BRIDGE="1"))

    def tell(self, **command):
        self.driver.stdin.write(json.dumps(command) + "\n"); self.driver.stdin.flush(); answer = json.loads(self.driver.stdout.readline() or '{"error": "the window is gone"}')
        if "value" not in answer: raise RuntimeError(json.dumps(answer))
        return answer["value"]

    def run(self, script): return self.tell(run=script)
    def go(self, address): self.tell(go=address); time.sleep(1.5)
    def reload(self): self.tell(reload=True); time.sleep(1.5)


def serve(folder):
    """Serves the folder as <address>/site/ and returns that address."""
    import functools
    room = tempfile.mkdtemp(); os.symlink(os.path.abspath(folder), room + "/site")
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=room)); threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_address[1]}/site/"
