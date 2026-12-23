// Serves a site folder for a browser check on a port of its own, and makes sure that the answers come from that folder:
// several checks may run on one machine at the same time.
const fs = require("fs"), path = require("path"), http = require("http"), { spawn } = require("child_process");
const port = Number(process.env.CHECK_PORT) || 20000 + (process.pid % 30000), address = `http://localhost:${port}/`;
const get = (file) => new Promise((resolve) => http.get({ host: "127.0.0.1", port, path: "/" + file }, (answer) => { const pieces = []; answer.on("data", (piece) => pieces.push(piece)); answer.on("end", () => resolve(Buffer.concat(pieces))); }).on("error", () => resolve(null)));
async function serve(folder) {
  const token = `served-by-${process.pid}-${Date.now()}.txt`;
  fs.writeFileSync(path.join(folder, token), token);
  const server = spawn("python3", ["-I", "-m", "http.server", String(port), "--bind", "127.0.0.1", "--directory", folder], { stdio: "ignore" });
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
module.exports = { port, address, serve, chosenByHand };
