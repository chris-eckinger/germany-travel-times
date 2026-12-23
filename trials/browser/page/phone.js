// Trial: the test for a real phone. One tap, one line of result. Every step is noted before it starts and its result as soon as it is there, so that a
// page closed by the phone still tells how far it came. Options for checks on a computer: ?tiles=coarse, ?memory=600 (MB at most), ?auto
import { settings } from "../settings.js";
import { loadManifest } from "../data.js";
import { loadTiles, tileAt, cornersOf, parentCornersOf, tileHeights } from "../tiles.js";
import { colourNumbersOf, COLOUR_LIST } from "../combine.js";
import { once, differences, startHelpers, withHelpers } from "./lab.js";
import { createGraphics } from "./lab-graphics.js";
import { splitOfLoading } from "./loading.js";
import { createHexagonLayer } from "./hexagon-layer.js";

const asked = new URLSearchParams(location.search), element = (id) => document.getElementById(id), KEY = "speed-test-1", results = globalThis.labResults = { lines: [], done: false };
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)), nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
const middleOf = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], round = (value) => (value < 10 ? value.toFixed(1) : value.toFixed(0));
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
let run = null;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(run)); } catch { /* private window: the line still shows at the end */ } };
const note = (text) => { run.parts.push(text); keep(); results.lines.push(text); };
const step = async (name, words, work) => {
  run.step = name; keep(); element("text").textContent = words; await pause(80);
  try { await work(); } catch (error) { note(`${name} FAILED: ${String((error && error.message) || error).slice(0, 90)}`); }
};
const lineOf = (one) => one.parts.join(" · ");
function show(text, one, again) {
  element("text").textContent = text; element("line").textContent = lineOf(one); element("line").hidden = false; element("sheet").hidden = false;
  element("go").textContent = "Copy the line"; element("go").onclick = async () => { try { await navigator.clipboard.writeText(lineOf(one)); element("go").textContent = "Copied"; } catch { element("text").textContent = "Copying did not work: press long on the line below and copy it."; } };
  if (again && !element("again")) { const button = document.createElement("button"); button.id = "again"; button.textContent = again.text; button.style.marginTop = "10px"; button.onclick = () => { button.remove(); start(again.tiles); }; element("sheet").append(button); }
}
function deviceText() {
  const agent = navigator.userAgent, system = (agent.match(/iPhone|iPad|Android [\d.]+|Mac OS X|Windows|Linux/) || ["?"])[0], browser = (agent.match(/(?:Edg|SamsungBrowser|FxiOS|Firefox|CriOS|Chrome|Version)\/\d+(\.\d+)?/) || ["?"])[0];
  return `${system} ${browser}, ${navigator.hardwareConcurrency || "?"} cores, ${navigator.deviceMemory ? navigator.deviceMemory + " GB or more, " : ""}${innerWidth}x${innerHeight}@${devicePixelRatio}`;
}

async function start(tileSet) {
  run = { parts: ["T2", new Date().toISOString().slice(0, 16), deviceText()], step: "", tiles: tileSet }; keep(); element("go").hidden = true; element("line").hidden = true;
  let awake = null; try { awake = await navigator.wakeLock.request("screen"); } catch { /* not every browser */ }
  let hidden = false; document.addEventListener("visibilitychange", () => { if (document.hidden) hidden = true; });
  let tiles = null, engine = null, stationCount = 0, found = null, today = null;
  await step("load", "1 of 6: loading the tiles…", async () => { const started = performance.now(); if (tileSet === "mixed") ({ tiles } = await splitOfLoading(note)); else tiles = await loadTiles(await loadManifest(), () => {}, tileSet); note(`${tileSet} ${tiles.count} tiles in ${round((performance.now() - started) / 1000)} s`); });
  if (tiles) await step("engine", "2 of 6: loading the timetable and searching from Berlin…", async () => {
    const started = performance.now(); engine = new Worker(new URL("lab-engine.js", import.meta.url), { type: "module" });
    ({ stationCount } = await once(engine, { type: "start", tiles: { count: tiles.count, latitudeE7: tiles.latitudeE7, longitudeE7: tiles.longitudeE7, accessOffsets: tiles.accessOffsets, accessStations: tiles.accessStations, accessSeconds: tiles.accessSeconds } }));
    const ready = performance.now(), place = tileAt(tiles, 52.525, 13.369), times = [], tileTimes = [];
    for (let time = 0; time < 2; time++) { found = await once(engine, { type: "search", place, direction: "from" }); times.push(found.searchMilliseconds); today = await once(engine, { type: "tiles" }); tileTimes.push(today.milliseconds); }
    note(`timetable ${round((ready - started) / 1000)} s, search ${times.map(round).join("/")} ms, tiles as today ${tileTimes.map(round).join("/")} ms`);
  });
  if (today) await step("helpers", "3 of 6: the same tiles on several helpers…", async () => {
    engine.terminate(); const texts = [];
    for (const number of [1, 2, 3, 4]) {
      if (number > 1 && number > (navigator.hardwareConcurrency || 4)) break;
      const helpers = await startHelpers(tiles, stationCount, number, "tilestep.wasm"), times = []; let last;
      try { for (let time = 0; time < 3; time++) { last = await withHelpers(helpers, tiles, found, "from"); times.push(last.milliseconds); } } finally { for (const { worker } of helpers) worker.terminate(); }
      const wrong = differences(last.minutes, today.minutes).count; texts.push(`x${number} ${times.map(round).join("/")}${wrong ? ` WRONG ${wrong}` : ""}`);
    }
    note("helpers " + texts.join(", ") + " ms");
  });
  if (today) await step("webgpu", "4 of 6: the same tiles on the graphics processor…", async () => {
    const started = performance.now(), graphics = await createGraphics(tiles, stationCount); if (graphics.missing) { note("WebGPU: " + graphics.missing); return; }
    const ready = performance.now() - started, times = []; let last;
    try { for (let time = 0; time < 3; time++) { last = await graphics.evaluate(found, "from"); times.push(last.milliseconds); } } finally { graphics.end(); }
    const wrong = differences(last.minutes, today.minutes).count; note(`WebGPU (${graphics.description}${graphics.isFallback ? ", software" : ""}) ${times.map(round).join("/")} ms, ready in ${round(ready)}, ${wrong ? wrong + " VALUES WRONG" : "same values"}`);
  });
  if (tiles) await step("drawing", "5 of 6: drawing. The map moves by itself…", async () => {
    const colours = [8, 23].map((hour) => colourNumbersOf(Float32Array.from({ length: tiles.count }, (_, tile) => { const value = today ? today.minutes[24 * tile + hour] : (tile >> 9) % 700; return value >= settings.noConnectionMinutes ? NaN : value; })));
    found = today = null; tiles.accessStations = tiles.accessSeconds = tiles.accessOffsets = null;
    await drawing(tiles, colours);
  });
  if (hidden) note("PAGE WAS IN THE BACKGROUND");
  tiles = null;
  await step("memory", "6 of 6: filling the memory. The page may reload now; the result stays.", async () => {
    const most = Number(asked.get("memory") || 3000), pieces = []; run.memory = 0; let refused = "";
    const random = crypto.getRandomValues(new Uint8Array(65536));                                // random, so that the phone cannot press it together
    while (run.memory < most) {
      try { const piece = new Uint8Array(50 << 20); for (let at = 0; at < piece.length; at += random.length) { piece.set(random, at); piece[at] = at >> 16; piece[at + 4096] = pieces.length; } pieces.push(piece); } catch (error) { refused = error.name; break; }
      run.memory += 50; keep(); await pause(60);
    }
    note(`memory: ${run.memory} MB more${refused ? ", then refused" : " without trouble"}`);
  });
  run.step = "done"; keep(); if (awake) awake.release().catch(() => {});
  show("Done. Please copy this line and send it.", run); results.done = true;
}

async function drawing(tiles, colours) {
  // the page's own map module; its street map stays switched off here
  const fetchOfBrowser = globalThis.fetch; globalThis.fetch = (address, ...more) => (String(address).includes(settings.mapStyleAddress) ? Promise.reject(new Error("no street map in the test")) : fetchOfBrowser(address, ...more));
  const mainText = await (await fetchOfBrowser("../main.js")).text(), { createMapView } = await import(".././mapview.js" + (mainText.match(/\.\/mapview\.js(\?v=\w+)?/)[1] || ""));
  const nothing = () => {}, view = createMapView(element("map"), { onSelect: nothing, onPoint: nothing, onPointLeft: nothing, onMoved: nothing, onMoving: nothing, onBackground: nothing }), map = view.map;
  await new Promise((resolve) => (map.loaded() ? resolve() : map.once("load", resolve)));
  const gl = map.getCanvas().getContext("webgl2"); if (!gl) { note("drawing: the map has no WebGL 2"); }
  let losses = 0; map.on("webglcontextlost", () => { losses++; });
  const onePixel = new Uint8Array(4), finished = () => { map.redraw(); if (gl) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, onePixel); } };   // reading a pixel waits until everything is drawn
  const count = tiles.count, heights = tileHeights(tiles);
  // copies: 1 = Germany; 3 = Germany three times side by side, about as many tiles as all countries together
  for (const copies of [1, 3]) {
    const shift = 105000000, longitudes = new Int32Array(count * copies), allHeights = new Float32Array(count * copies), low = new Uint32Array(count * copies), isFine = tiles.isFine ? new Uint8Array(count * copies) : undefined, allColours = colours.map(() => new Uint8Array(count * copies));
    for (let copy = 0; copy < copies; copy++) { const from = copy * count; for (let tile = 0; tile < count; tile++) longitudes[from + tile] = tiles.longitudeE7[tile] + copy * shift; allHeights.set(heights, from); low.set(tiles.low, from); if (isFine) isFine.set(tiles.isFine, from); allColours.forEach((list, number) => list.set(colours[number], from)); }
    const moved = (corners, copy) => { if (!copy) return corners; const out = Array.from(corners); for (let at = 0; at < out.length; at += 2) out[at] += copy * shift / 1e7; return out; };
    const corners = (tile) => moved(cornersOf(tiles.levels[0], tile % count), Math.floor(tile / count)), parents = (tile) => moved(parentCornersOf(tiles, tile % count), Math.floor(tile / count)), isFirstOfSeven = (tile) => ((low[tile] >>> 18) & 7) === 0;
    const centre = [copies === 1 ? 10.4 : 20.9, 51.2], texts = [], farOut = copies === 1 ? 5.3 : 4.3; let shown = 0, layer = null, box = null, zoomPainted = 0, paintEnd = 0, paintTook = 0;
    const paint = () => { const started = performance.now(); box = view.box(settings.paintedMarginShare); zoomPainted = map.getZoom(); view.paintStamps(box, longitudes, allHeights, allColours[shown], COLOUR_LIST, corners, isFine, isFirstOfSeven); paintEnd = performance.now(); paintTook = paintEnd - started; };
    const paintIfNeeded = () => { const now = view.box(0); if (performance.now() - paintEnd < 2 * paintTook || (Math.abs(map.getZoom() - zoomPainted) < settings.zoomChangeThatRepaintsWhileMoving && now.west >= box.west && now.east <= box.east && now.south >= box.south && now.north <= box.north)) return; paint(); };      // the page's own rule while the map moves
    for (const way of ["canvas", "WebGL"]) {
      const colour = [], frames = []; let ready = "";
      if (way === "WebGL") {
        const started = performance.now(); view.hexagonCanvas.width = view.hexagonCanvas.height = 2; view.showPicture(box);
        layer = createHexagonLayer(map, { count: count * copies, longitudeE7: longitudes, isFine, low }, allHeights, corners, parents, { opacity: settings.hexagonOpacity, lines: null }); map.addLayer(layer.layer, "selection-halo");
        if (layer.failure()) { texts.push("WebGL failed: " + layer.failure().slice(0, 80)); break; }
        ready = `, ready in ${round(performance.now() - started)}`;
      }
      for (const zoom of [farOut, 8]) {
        map.jumpTo({ center: centre, zoom }); if (way === "canvas") paint(); else layer.setColours(allColours[shown], COLOUR_LIST); finished(); await pause(150);
        const times = []; for (let time = 0; time < 4; time++) { shown = 1 - shown; const started = performance.now(); if (way === "canvas") paint(); else layer.setColours(allColours[shown], COLOUR_LIST); finished(); times.push(performance.now() - started); await nextFrame(); }
        colour.push(round(middleOf(times)));
      }
      for (const zoom of [farOut, 7.5]) {
        map.jumpTo({ center: centre, zoom }); if (way === "canvas") paint(); finished(); await pause(300);
        const marks = []; let on = true; const mark = (time) => { marks.push(time); if (way === "canvas") paintIfNeeded(); if (on) requestAnimationFrame(mark); }; requestAnimationFrame(mark);
        map.easeTo({ center: [centre[0] + 1.5, centre[1] + 0.6], zoom: zoom + 1.5, duration: 2000, essential: true }); await pause(2100); on = false; await nextFrame();
        const between = marks.slice(1).map((time, at) => time - marks[at]); frames.push(`${round(middleOf(between))}/${round(Math.max(...between))}`);
      }
      texts.push(`${way} new colours ${colour.join(", ")} ms, moving ${frames.join(", ")} ms per frame (middle/slowest)${ready}`);
    }
    if (layer && !layer.failure()) { globalThis.phoneTestLayer = layer; map.removeLayer(layer.layer.id); }
    note(`drawing ${(count * copies / 1e6).toFixed(1)} M: ${texts.join("; ")}`); await pause(200);
  }
  if (losses) note(`WebGL lost ${losses} times`);
  map.remove(); globalThis.fetch = fetchOfBrowser;
}

const earlier = read(), small = navigator.deviceMemory && navigator.deviceMemory <= settings.coarseTilesUpToGigabytes;
element("go").onclick = () => start(asked.get("tiles") || (small ? "coarse" : "mixed"));
if (earlier && earlier.step && earlier.step !== "done") {
  // the phone closed or reloaded the page during a step
  earlier.parts.push(earlier.step === "memory" ? `memory: page closed after ${earlier.memory} MB more` : `PAGE CLOSED during "${earlier.step}"`); earlier.step = "done"; try { localStorage.setItem(KEY, JSON.stringify(earlier)); } catch { /* shown anyway */ }
  const early = earlier.parts.at(-1).startsWith("PAGE"); show(early ? "The phone closed the page during the test. That is a result too: please copy this line and send it. Then, if you like, run the smaller test." : "Done. The page was closed while the memory was filled, as expected. Please copy this line and send it.", earlier, early && earlier.tiles !== "coarse" ? { text: "Run the smaller test", tiles: "coarse" } : null); results.done = true;
} else if (earlier && earlier.step === "done") show("The result of the last test:", earlier, { text: "Test again", tiles: earlier.tiles });
if (asked.has("auto")) start(asked.get("tiles") || "mixed");
