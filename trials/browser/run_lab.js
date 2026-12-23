// Runs lab.html (or another page of the trial) in Chromium over a copy of the published site plus page/, and prints its lines.
//     node trials/browser/run_lab.js "lab.html?helpers=1,2,3" [software-graphics]
const { chromium } = require("playwright"), fs = require("fs"), os = require("os"), path = require("path"), { spawn } = require("child_process");
const root = path.resolve(__dirname, "..", ".."), folder = fs.mkdtempSync(path.join(os.tmpdir(), "lab-")), port = 22000 + process.pid % 9000;
for (const name of fs.readdirSync(path.join(root, "docs"))) fs.symlinkSync(path.join(root, "docs", name), path.join(folder, name));
fs.symlinkSync(path.join(__dirname, "page"), path.join(folder, "speed-test"));
(async () => {
  const server = spawn("python3", ["-I", "-m", "http.server", String(port), "--bind", "127.0.0.1", "--directory", folder], { stdio: "ignore" }); await new Promise((resolve) => setTimeout(resolve, 700));
  const browser = await chromium.launch({ args: process.argv[3] === "software-graphics" ? ["--enable-unsafe-webgpu", "--use-webgpu-adapter=swiftshader", "--enable-features=Vulkan"] : [] });
  try {
    const page = await browser.newPage(); page.on("pageerror", (error) => console.log("script error:", error.message)); page.on("crash", () => console.log("the page crashed"));
    await page.goto(`http://localhost:${port}/speed-test/${process.argv[2] || "lab.html"}`);
    let shown = 0; const show = async () => { const lines = await page.evaluate(() => (globalThis.labResults ? labResults.lines : [])); for (; shown < lines.length; shown++) console.log(lines[shown]); };
    while (!(await page.evaluate(() => Boolean(globalThis.labResults && labResults.done)))) { await show(); await new Promise((resolve) => setTimeout(resolve, 500)); }
    await show();
  } finally { await browser.close(); server.kill(); fs.rmSync(folder, { recursive: true }); }
})().catch((error) => { console.log("FAILED", error.message); process.exit(1); });
