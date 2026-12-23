// Trial: how the time for the tiles divides into download, storing, unpacking and building. The files are downloaded anew once and kept where the site keeps them.
import { loadManifest, readContainerDirectory, unpackStream } from "../data.js";
import { loadTiles } from "../tiles.js";
import { settings } from "../settings.js";
export async function splitOfLoading(say) {
  const manifest = await loadManifest(), files = [...manifest.finer_tiles.groups.split.parts, ...manifest.tiles.parts, manifest.tiles.population].map((part) => part.file.file), addressOf = (file) => new URL("../" + file, import.meta.url).href;
  const timed = async (work) => { const started = performance.now(), result = await work(); return [performance.now() - started, result]; }, seconds = (value) => (value / 1000).toFixed(2) + " s";
  const [download, buffers] = await timed(async () => { const all = []; let next = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (next < files.length) { const at = next++; all[at] = await (await fetch(addressOf(files[at]), { cache: "reload" })).arrayBuffer(); } })); return all; });
  let storing = 0, reading = 0;
  if (globalThis.caches) {
    const store = await caches.open(settings.dataCacheName);
    [storing] = await timed(async () => { for (const [at, file] of files.entries()) await store.put(addressOf(file), new Response(buffers[at], { headers: { "content-type": "application/octet-stream" } })); });
    [reading] = await timed(async () => { for (const file of files) await (await store.match(addressOf(file))).arrayBuffer(); });
  }
  const containers = buffers.map(readContainerDirectory), streams = containers.flatMap((container) => Object.keys(container.streams).map((name) => [container, name]));
  const byName = {}; let unpackedBytes = 0;
  const [inTurn] = await timed(async () => { for (const [container, name] of streams) { const [time, values] = await timed(() => unpackStream(container, name)); byName[name] = (byName[name] || 0) + time; unpackedBytes += values.byteLength; } });
  const [sideBySide] = await timed(() => Promise.all(streams.map(([container, name]) => unpackStream(container, name))));
  const [whole, tiles] = await timed(() => loadTiles(manifest, () => {}, "mixed"));
  say(`tiles: ${files.length} files, ${(buffers.reduce((sum, buffer) => sum + buffer.byteLength, 0) / 1e6).toFixed(1)} MB, download ${seconds(download)}, storing ${seconds(storing)}, reading ${seconds(reading)}, unpacking ${streams.length} streams (${(unpackedBytes / 1e6).toFixed(0)} MB) in turn ${seconds(inTurn)}, side by side ${seconds(sideBySide)}, page's loader with the files kept ${seconds(whole)}, so putting together about ${seconds(whole - inTurn - reading)}`);
  return { byName, tiles };
}
if (globalThis.document && location.pathname.endsWith("loading.html")) {
  const results = globalThis.labResults = { lines: [], done: false }, say = (line) => { results.lines.push(line); document.getElementById("lines").textContent = results.lines.join("\n"); };
  try { let byName; for (let time = 0; time < 3; time++) ({ byName } = await splitOfLoading(say)); say(Object.entries(byName).sort((a, b) => b[1] - a[1]).map(([name, time]) => name + " " + time.toFixed(0) + " ms").join(", ")); } catch (error) { say("STOPPED: " + error.message); }
  results.done = true;
}
