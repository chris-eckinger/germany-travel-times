// Serves a site folder for a browser check on a port of its own, and makes sure that the answers come from that folder:
// several checks may run on one machine at the same time.
const fs = require("fs"), path = require("path"), http = require("http"), { spawn } = require("child_process");
const port = Number(process.env.CHECK_PORT) || 20000 + (process.pid % 30000), address = `http://localhost:${port}/`;
const get = (file) => new Promise((resolve) => http.get({ host: "127.0.0.1", port, path: "/" + file }, (answer) => { const pieces = []; answer.on("data", (piece) => pieces.push(piece)); answer.on("end", () => resolve(Buffer.concat(pieces))); }).on("error", () => resolve(null)));
// Without { withExample: true } the page starts empty, as the checks expect that choose their first place themselves: the ready-made example (prototype/make_example.mjs)
// is taken out of the regions' index on the way.
const WITHOUT_EXAMPLE = `import functools, http.server, io, json, os, sys
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *words): pass
    def send_head(self):
        path = self.translate_path(self.path)
        if os.path.basename(path) != "index.json" or not os.path.basename(os.path.dirname(path)).startswith("regions-") or not os.path.isfile(path): return super().send_head()
        with open(path, "rb") as file: index = json.load(file)
        index.pop("example", None); body = json.dumps(index).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(body))); self.end_headers(); return io.BytesIO(body)
http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), functools.partial(Handler, directory=sys.argv[2])).serve_forever()`;
async function serve(folder, { withExample = false } = {}) {
  const token = `served-by-${process.pid}-${Date.now()}.txt`;
  fs.writeFileSync(path.join(folder, token), token);
  const server = spawn("python3", withExample ? ["-I", "-m", "http.server", String(port), "--bind", "127.0.0.1", "--directory", folder] : ["-I", "-c", WITHOUT_EXAMPLE, String(port), folder], { stdio: "ignore" });
  let answer = null;
  try { for (let attempt = 0; attempt < 50 && !(answer && String(answer) === token); attempt++) { await new Promise((resolve) => setTimeout(resolve, 200)); answer = await get(token); } } finally { fs.rmSync(path.join(folder, token)); }
  if (String(answer) !== token || server.exitCode !== null) { server.kill(); throw new Error(`port ${port} does not answer with ${folder}: another server is there`); }
  return server;
}
// For the checks of countries chosen by hand, the way back beside "all countries on" (everywhere_check.js): the browser's pages have the switches.
const chosenByHand = (browser) => {
  const open = browser.newContext.bind(browser);
  browser.newContext = async (options) => {
    const context = await open(options);
    await context.addInitScript(() => { try { localStorage.setItem("germany-travel-times-v1-trials", JSON.stringify({ everywhere: "off" })); } catch (error) { /* an empty first page */ } });
    return context;
  };
  return browser;
};
// For the lines behind "More" on the card: runs in the page and presses "More" on every card that opens (context.addInitScript(keepMoreOpen) or tab.evaluate(keepMoreOpen)).
const keepMoreOpen = () => { setInterval(() => { const more = document.getElementById("moreButton"); if (more && !more.hidden && more.textContent === "More" && !document.getElementById("selectionCard").hidden) more.click(); }, 60); };
module.exports = { port, address, serve, chosenByHand, keepMoreOpen };
// web/regionmap.js in the check's folder, with the names of the first two tile files as pack_trial.py put them into the packed page (they carry their content).
module.exports.linkRegionMap = (web, trial, folder) => {
  const fs = require("fs"), path = require("path"), line = /const FIRST_FILES = \{[^}]*\};/, to = path.join(folder, "regionmap.js"), packed = line.exec(fs.readFileSync(path.join(trial, "regionmap.js"), "utf8")), own = fs.readFileSync(path.join(web, "regionmap.js"), "utf8");
  fs.rmSync(to, { force: true }); fs.writeFileSync(to, packed ? own.replace(line, packed[0]) : own);
};
