// Downloading the site's data files and reading the container format (prep/README.md). Used by the page and by the worker.
import { settings } from "./settings.js?v=24234ffaa1";

const ARRAY_TYPES = { "1,0": Uint8Array, "2,0": Uint16Array, "4,0": Uint32Array, "4,1": Int32Array };

export async function loadManifest() {
  const response = await fetch(new URL("manifest.json", import.meta.url), { cache: "no-cache" });
  if (!response.ok) throw new Error("Could not load manifest.json (status " + response.status + ")");
  return response.json();
}

// Every data file named in the manifest, as paths relative to the site.
export function dataFilesOf(manifest) {
  const files = [manifest.engine.file, manifest.stations.file.file, manifest.footpaths.file.file, manifest.tiles.population.file.file];
  for (const day of Object.values(manifest.days)) files.push(day.file.file);
  for (const part of manifest.tiles.parts) files.push(part.file.file);
  for (const part of manifest.finer_tiles.groups.split.parts) files.push(part.file.file);
  return files;
}

async function openDataCache() {
  try { return self.caches ? await self.caches.open(settings.dataCacheName) : null; } catch (error) { return null; }
}

// Downloads one data file. File names carry a content hash, so a file kept from an earlier visit is still right and is
// not downloaded again. The browser's Cache storage holds them; where that is not available, the browser's ordinary cache does.
export async function fetchDataFile(file) {
  const address = new URL(file, import.meta.url).href;
  const cache = await openDataCache();
  if (cache) {
    try { const kept = await cache.match(address); if (kept) return await kept.arrayBuffer(); } catch (error) { /* fall through to the download */ }
  }
  const response = await fetch(address);
  if (!response.ok) throw new Error("Could not download " + file + " (status " + response.status + ")");
  if (cache) { try { await cache.put(address, response.clone()); } catch (error) { /* no room: carry on without keeping it */ } }
  return response.arrayBuffer();
}

// Removes kept files that the current manifest no longer names. countryFiles: the files of the other countries, or null
// when their list could not be read; those files are then left alone.
export async function removeOutdatedDataFiles(manifest, countryFiles) {
  const cache = await openDataCache();
  if (!cache) return;
  const current = new Set([...dataFilesOf(manifest), ...(countryFiles || [])].map((file) => new URL(file, import.meta.url).href));
  try { for (const request of await cache.keys()) if (!current.has(request.url) && (countryFiles || !request.url.includes("/data/countries/"))) await cache.delete(request); } catch (error) { /* not important */ }
}

// Reads the header and the directory of a container. Returns { header, streams: name -> { type, count, offset, storedBytes } }.
export function readContainerDirectory(buffer) {
  const bytes = new Uint8Array(buffer), view = new DataView(buffer);
  const text = (start, length) => { let result = ""; for (let index = start; index < start + length && bytes[index]; index++) result += String.fromCharCode(bytes[index]); return result; };
  if (text(0, 8) !== "GTTDATA1") throw new Error("A data file is not in the expected format");
  const header = { compressed: view.getUint32(16, true) === 1, content: text(20, 16), serviceDate: view.getUint32(36, true),
    stationCount: view.getUint32(40, true), tripCount: view.getUint32(44, true), hopCount: view.getUint32(48, true) };
  const streams = {};
  for (let entry = 0, count = view.getUint32(12, true); entry < count; entry++) {
    const at = 64 + 40 * entry, type = ARRAY_TYPES[bytes[at + 24] + "," + bytes[at + 25]];
    if (!type) throw new Error("A data file holds a number type this page does not know");
    streams[text(at, 24)] = { type, count: view.getUint32(at + 28, true), offset: view.getUint32(at + 32, true), storedBytes: view.getUint32(at + 36, true) };
  }
  return { header, streams, buffer };
}

function storedBytesOf(container, stream) { return new Uint8Array(container.buffer, stream.offset, stream.storedBytes); }

// Unpacks one stream piece by piece and hands each piece to write(bytes, position). Keeps no second copy of the stream.
export async function unpackStreamInto(container, name, write) {
  const stream = container.streams[name];
  if (!stream) throw new Error("A data file lacks the stream " + name);
  const stored = storedBytesOf(container, stream), expectedBytes = stream.count * stream.type.BYTES_PER_ELEMENT;
  if (!container.header.compressed) { write(stored, 0); return expectedBytes; }
  const reader = new Blob([stored]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
  let position = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (position + value.length > expectedBytes) throw new Error("The stream " + name + " is longer than announced");
    write(value, position); position += value.length;
  }
  if (position !== expectedBytes) throw new Error("The stream " + name + " is shorter than announced");
  return expectedBytes;
}

// Unpacks one stream into a new array of its number type.
export async function unpackStream(container, name) {
  const stream = container.streams[name];
  if (!stream) throw new Error("A data file lacks the stream " + name);
  const result = new stream.type(stream.count), bytes = new Uint8Array(result.buffer);
  await unpackStreamInto(container, name, (piece, position) => bytes.set(piece, position));
  return result;
}
