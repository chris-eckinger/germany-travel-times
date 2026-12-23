// Memory of the page in WebKit: the page process, highest and after calculating (Linux build, so only a guide for an iPhone).
// EMPTY=1: no place, so nothing is calculated.
// WEBKITDRIVER=… MINIBROWSER=… xvfb-run -a node independent-tests/memory.mjs <address> <countries or none> [weekday|friday|…]
import { spawn } from "node:child_process"; import fs from "node:fs";
const [address, list, ...days] = process.argv.slice(2), countries = list === "none" ? [] : list.split(","), port = 20000 + process.pid % 30000, sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const driver = spawn(process.env.WEBKITDRIVER, ["--port=" + port], { stdio: "ignore" }); let session = "";
const call = async (method, where, body) => { const reply = await fetch(`http://127.0.0.1:${port}${session}${where}`, { method, headers: { "content-type": "application/json" }, body: body && JSON.stringify(body) }), { value } = await reply.json(); if (!reply.ok) throw new Error(value.message); return value; };
const run = (work, ...args) => call("POST", "/execute/sync", { script: `return (${work}).apply(null, arguments)`, args });
const until = async (work) => { for (const end = Date.now() + 200000; Date.now() < end; await sleep(300)) try { if (await run(work)) return; } catch { /* the page is loading */ } throw new Error("waited in vain"); };
const pages = () => { const parent = {}, name = {}; for (const id of fs.readdirSync("/proc")) if (/^\d+$/.test(id)) try { const text = fs.readFileSync(`/proc/${id}/stat`, "utf8"), end = text.lastIndexOf(")"); parent[id] = text.slice(end + 2).split(" ")[1]; name[id] = text.slice(text.indexOf("(") + 1, end); } catch { /* gone */ }
  return Object.keys(name).filter((id) => /^WebKitWebProces/.test(name[id])).filter((id) => { for (let up = id; up && up !== "0"; up = parent[up]) if (up === String(driver.pid)) return true; return false; }); };
const pss = () => Math.max(0, ...pages().map((id) => { try { return Number(/^Pss:\s+(\d+)/m.exec(fs.readFileSync(`/proc/${id}/smaps_rollup`, "utf8"))[1]) / 1024; } catch { return 0; } }));
let top = 0; const watch = setInterval(() => { top = Math.max(top, pss()); }, 250);
const done = () => until(() => globalThis.germanyTravelTimes && (!germanyTravelTimes.state.places.length || germanyTravelTimes.isComplete()) && !germanyTravelTimes.calculations.state.running && !germanyTravelTimes.isRefining());
try {
  for (let attempt = 0; ; attempt++) try { session = "/session/" + (await call("POST", "/session", { capabilities: { alwaysMatch: { browserName: "MiniBrowser", "webkitgtk:browserOptions": { binary: process.env.MINIBROWSER, args: ["--automation"] } } } })).sessionId; break; } catch (error) { if (attempt > 40) throw error; await sleep(250); }
  await call("POST", "/window/rect", { width: 390, height: 844 }); await call("POST", "/url", { url: address + "countries.json" });
  await run((keys, empty) => { localStorage.setItem("germany-travel-times-v1", JSON.stringify({ places: empty ? [] : [{ name: "Test", weight: 1, point: [525250000, 133694000] }], direction: "from", kindOfDay: "weekday" })); localStorage.setItem("germany-travel-times-v1-countries", JSON.stringify(keys)); }, countries, Boolean(process.env.EMPTY));
  const bare = Math.round(pss());
  top = 0; await call("POST", "/url", { url: address }); await done(); await sleep(4000); const kinds = {}; for (const id of pages()) for (const part of fs.readFileSync(`/proc/${id}/smaps`, "utf8").split(/\n(?=[0-9a-f]+-[0-9a-f]+ )/)) { const what = /^\S+ \S+ \S+ \S+ \S+ *(.*)/.exec(part)[1].replace(/.*\//, "").replace(/\d+/g, "#") || "unnamed", size = Number(/\nPss:\s+(\d+)/.exec(part)?.[1] || 0) / 1024; kinds[what] = (kinds[what] || 0) + size; }
  const marks = [`empty page ${bare}`, `largest parts ${Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([what, size]) => what + " " + Math.round(size)).join(", ")}`, `weekday ${Math.round(pss())} now, ${Math.round(top)} highest`];
  for (const day of days) { await run((value) => document.querySelector(`#kindOfDaySwitch button[data-value="${value}"]`).click(), day); await sleep(500); await done(); await sleep(3000); marks.push(`${day} ${Math.round(pss())} now, ${Math.round(top)} highest`); }
  console.log(`${list}: ${marks.join("; ")} (MB)`);
} catch (error) { console.log(`${list}: ${error.message}; ${Math.round(pss())} now, ${Math.round(top)} highest (MB)`); }
clearInterval(watch); await call("DELETE", "").catch(() => {}); driver.kill(); process.exit(0);
