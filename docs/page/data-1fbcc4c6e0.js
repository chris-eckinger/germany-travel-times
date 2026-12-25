// Downloading the site's data files and reading the container format (prep/README.md). Used by the page and by the worker.
import { settings } from "./settings-1fbcc4c6e0.js?v=1fbcc4c6e0";

const ARRAY_TYPES = { "1,0": Uint8Array, "2,0": Uint16Array, "4,0": Uint32Array, "4,1": Int32Array };

// Thrown when a file did not arrive after every try. The page then offers to try again (main.js).
// Where a file named in the lists lies. prototype/share_with_page.py puts another line here, for a trial that reads the country files of the page for everyone.
const addressOf = (file) => new URL(file, import.meta.url).href;
export class DownloadError extends Error {
  constructor(file, reason) { super(DOWNLOAD_FAILED + " (" + file.split("/").pop() + ": " + reason + ")"); this.name = "DownloadError"; }
}
export const DOWNLOAD_FAILED = "A file could not be downloaded";      // the worker reports failures as text; the page knows them by this

// Speeds in bytes per second. visitSpeeds: of the larger files that have arrived in this visit, to tell a single file that
// trickles from a connection that is slow as a whole. running: the requests under way.
const visitSpeeds = [], running = new Set();
let extraRequests = 0, tricklingSince = 0, isTrickling = false, tellTrickling = null, watch = null;
export const usualSpeed = () => (visitSpeeds.length ? [...visitSpeeds].sort((a, b) => a - b)[visitSpeeds.length >> 1] : 0);
export function noteUsualSpeed(speed) { if (speed > 0) visitSpeeds.push(speed); }                  // the worker is told what the page has seen
// listener(true) when everything under way has only trickled for long, listener(false) when that is over.
export function onTrickling(listener) { tellTrickling = listener; }
// listener(bytes) with what has arrived since the last call, a few times a second while something is loading: so the page can say so.
let tellLoading = null, untold = 0, tellTimer = null;
export function onLoading(listener) { tellLoading = listener; }
function countBytes(bytes) { untold += bytes; if (tellLoading && !tellTimer) tellTimer = setTimeout(() => { tellTimer = null; tellLoading(untold); untold = 0; }, 300); }
// The speed over the last seconds, or null while the request is younger than that.
function recentSpeed(run) {
  const span = settings.downloadSlowMilliseconds, from = performance.now() - span;
  if (run.started > from) return null;
  while (run.arrivals.length && run.arrivals[0].time < from) run.arrivals.shift();
  return run.arrivals.reduce((sum, arrival) => sum + arrival.bytes, 0) / (span / 1000);
}
function watchTrickling() {
  const speeds = [...running].map(recentSpeed), now = performance.now();
  const allSlow = speeds.length > 0 && speeds.every((speed) => speed !== null && speed < settings.downloadSlowBytesPerSecond) && speeds.some((speed) => speed > 0);
  if (!allSlow) tricklingSince = 0; else if (!tricklingSince) tricklingSince = now;
  const isNow = allSlow && now - tricklingSince > settings.downloadTrickleMillisecondsBeforeNote;
  if (isNow !== isTrickling) { isTrickling = isNow; if (tellTrickling) tellTrickling(isNow); }
  if (!running.size) { clearInterval(watch); watch = null; }
}

// What has arrived of a file whose download broke off: the next try asks only for the rest ("If-Range": the whole file if it has changed meanwhile).
// Only for files with a fingerprint in their name (the first ten digits of their SHA-256): what is put together from two tries is checked against it, and
// if it does not fit, the file is loaded anew from the start, past the browser's cache, and never in pieces again. (Browsers join the pieces of a broken
// download in their cache by themselves; so after a broken try the file is checked in any case.) What arrives counts unpacked; browsers ask for a rest without compression.
const FINGERPRINT = /[-.]([0-9a-f]{10})\.[a-z]+$/;
const emptyPart = (address) => ({ pieces: [], length: 0, etag: null, isJoined: false, hasBroken: false, inDoubt: false, fingerprint: globalThis.crypto && crypto.subtle ? (FINGERPRINT.exec(address) || [])[1] || null : null });
const forget = (part) => { part.pieces = []; part.length = 0; part.etag = null; part.isJoined = false; };
const doubt = (part) => { forget(part); part.inDoubt = true; };
const asksForRest = (part) => Boolean(part.fingerprint && !part.inDoubt && part.length && part.etag);
function isTheRest(response, part) {
  const range = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(response.headers.get("content-range") || "");
  return Boolean(range) && Number(range[1]) === part.length && Number(range[2]) === Number(range[3]) - 1;
}
async function isWhole(bytes, part) {
  if (!part.fingerprint || !part.isJoined && !part.hasBroken) return true;
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest.subarray(0, 5), (one) => one.toString(16).padStart(2, "0")).join("") === part.fingerprint;
}

// One request. Its clock starts afresh with every piece that arrives; only silence ends it.
function request(address, options, part) {
  const control = new AbortController(), wait = settings.downloadMillisecondsWithoutBytes, run = { started: performance.now(), arrivals: [], stop: () => control.abort() };
  let timer = null, due = 0, stalled = false;
  const restartClock = () => { clearTimeout(timer); due = Date.now() + wait; timer = setTimeout(expired, wait); };
  // Much later than due: the device slept meanwhile, which says nothing about the connection.
  const expired = () => { if (Date.now() > due + wait) { restartClock(); return; } stalled = true; control.abort(); };
  const receive = async () => {
    restartClock(); running.add(run); if (!watch) watch = setInterval(watchTrickling, 1000);
    try {
      const isAsked = asksForRest(part), response = await fetch(address, { ...options, ...(part.inDoubt ? { cache: "reload" } : {}), ...(isAsked ? { headers: { Range: "bytes=" + part.length + "-", "If-Range": part.etag } } : {}), signal: control.signal });
      if (isAsked && (response.status === 416 || response.status === 206 && !isTheRest(response, part))) { control.abort(); doubt(part); return { status: 0, reason: "the rest of the file did not fit" }; }
      if (!response.ok) { control.abort(); return { status: response.status }; }
      if (response.status === 206) part.isJoined = true; else { forget(part); part.etag = (response.headers.get("etag") || "").replace(/^W\//, "") || null; }      // a file compressed on the way has a weak mark
      const reader = response.body.getReader(), before = part.length;
      for (;;) {
        restartClock();
        const { done, value } = await reader.read();
        if (done) break;
        part.pieces.push(value); part.length += value.length; run.arrivals.push({ time: performance.now(), bytes: value.length }); countBytes(value.length);
      }
      if (part.length - before >= settings.downloadBytesThatTellSpeed) visitSpeeds.push((part.length - before) / Math.max(0.05, (performance.now() - run.started) / 1000));
      const bytes = new Uint8Array(part.length);
      let position = 0;
      for (const piece of part.pieces) { bytes.set(piece, position); position += piece.length; }
      if (!(await isWhole(bytes, part))) { doubt(part); return { status: 0, reason: "the pieces of the file did not fit" }; }
      return { status: response.status, buffer: bytes.buffer, contentType: response.headers.get("content-type") || "application/octet-stream" };
    } catch (error) {
      return { status: 0, reason: stalled ? "the connection stopped answering" : String((error && error.message) || error) };
    } finally { clearTimeout(timer); running.delete(run); }
  };
  run.result = receive();
  return run;
}

// One try. While the file comes far slower than the others of this visit did, a second request for it runs beside the
// first, which goes on: what is complete first counts. A second request that trickles too is replaced a few times.
function downloadOnce(address, options, part) {
  return new Promise((resolve) => {
    const first = request(address, options, part);
    let extra = null, extrasLeft = settings.downloadExtraRequests, openCount = 1, failure = null;
    // Silence (no byte at all) is left to the clock of the request.
    const isFarTooSlow = (run) => { const speed = recentSpeed(run); return speed > 0 && speed < settings.downloadSlowBytesPerSecond && usualSpeed() >= 10 * Math.max(1, speed); };
    const settle = (run) => run.result.then((result) => {
      openCount--;
      if (run === extra) { extra = null; extraRequests--; }
      if (result.buffer) { finish(result); return; }
      if (run === first || !failure) failure = result;
      if (!openCount) finish(failure);
    });
    const look = setInterval(() => {
      if (extra && isFarTooSlow(extra) && extrasLeft) { extra.stop(); return; }              // the next look starts another
      if (extra || !extrasLeft || extraRequests >= settings.downloadExtraRequestsAtOnce || !isFarTooSlow(first)) return;
      // Past the browser's cache: there a second request for the same address would wait for the first.
      extrasLeft--; extraRequests++; openCount++; extra = request(address, { ...options, cache: "no-store" }, { ...part, pieces: [...part.pieces] }); settle(extra);
    }, 1000);
    const finish = (result) => { clearInterval(look); first.stop(); if (extra) extra.stop(); resolve(result); };
    settle(first);
  });
}

// At most settings.downloadsSideBySide at a time in one thread. A browser opens about six connections to a server without HTTP/2;
// a request beyond them would wait there unseen, and its silence would be taken for a dead connection.
let downloadsUnderWay = 0;
const downloadsWaiting = [];
async function inTurn(work) {
  if (downloadsUnderWay >= settings.downloadsSideBySide) await new Promise((resolve) => downloadsWaiting.push(resolve)); else downloadsUnderWay++;
  try { return await work(); } finally { if (downloadsWaiting.length) downloadsWaiting.shift()(); else downloadsUnderWay--; }
}

// Downloads one file of the site and tries again when the connection breaks off or goes silent, each file by itself.
// A file the site does not have (status 404 and the like) is not asked for twice.
// isLoading: whether a file is on its way in this thread, the pauses between the tries included (standstill.js).
let filesUnderWay = 0;
export const isLoading = () => filesUnderWay > 0;
const counted = async (work) => { filesUnderWay++; try { return await work(); } finally { filesUnderWay--; } };
export const download = (file, options) => counted(() => downloadInTries(file, options));
async function downloadInTries(file, { fetchOptions = {}, pauses = settings.downloadPauses } = {}) {
  const address = addressOf(file), part = emptyPart(address);
  for (let attempt = 0; ; attempt++) {
    const before = part.length, result = await inTurn(() => downloadOnce(address, fetchOptions, part));
    if (result.buffer) return result;
    part.hasBroken = true;
    if (part.isJoined && part.length > before) attempt = 0;                   // it gets on, piece by piece: the tries count from here
    const reason = result.status ? "status " + result.status : result.reason, mayPass = !result.status || result.status >= 500 || result.status === 429 || result.status === 408;
    if (!mayPass || attempt >= pauses.length) throw new DownloadError(file, reason);
    await new Promise((resolve) => setTimeout(resolve, pauses[attempt]));
  }
}
export async function downloadJson(file) { return JSON.parse(new TextDecoder().decode((await download(file, { fetchOptions: { cache: "no-cache" } })).buffer)); }
// A ready-made list result: the page can calculate it instead, so it gives up a little earlier.
export const downloadReadyMade = async (file) => (await download(settings.readyMadeAddress + file, { pauses: settings.downloadPauses.slice(0, -1) })).buffer;

export const loadManifest = () => downloadJson("manifest.json");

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
// The file is handed over as soon as it is here; it is written into the storage meanwhile (beingKept: until that is done, a
// second request for it in the same thread gets the same bytes and does not download it again).
const beingKept = new Map();
export const fetchDataFile = (file) => counted(() => fetchOrFind(file));
async function fetchOrFind(file) {
  if (beingKept.has(file)) return beingKept.get(file);
  const address = addressOf(file);
  const cache = await openDataCache();
  if (cache) {
    try { const kept = await cache.match(address); if (kept) return await kept.arrayBuffer(); } catch (error) { /* fall through to the download */ }
  }
  const { buffer, contentType } = await download(file);
  if (cache) {
    beingKept.set(file, buffer);
    cache.put(address, new Response(buffer, { headers: { "content-type": contentType } })).catch(() => { /* no room: carry on without keeping it */ }).finally(() => beingKept.delete(file));
  }
  return buffer;
}

// Gives the memory of a file from fetchDataFile back at once, when nothing uses its bytes any more. Not while it is still being kept: another one can get the same bytes.
export function releaseDataFile(file, buffer) { if (!beingKept.has(file)) release(new Uint8Array(buffer)); }

// Removes kept files that the current manifest no longer names. countryFiles: the files of the other countries, or null
// when their list could not be read; those files are then left alone.
export async function removeOutdatedDataFiles(manifest, countryFiles) {
  const cache = await openDataCache();
  if (!cache) return;
  const reader = manifest.prestored && manifest.prestored.reader, current = new Set([...dataFilesOf(manifest), ...(reader ? [reader.file] : []), ...(countryFiles || [])].map((file) => addressOf(file)));
  try { for (const request of await cache.keys()) if (!current.has(request.url) && (countryFiles || !request.url.includes("/data/countries/"))) await cache.delete(request); } catch (error) { /* not important */ }
}

// The same for the map by regions: keeps only the files named here (paths relative to the page). What lies in estimate/ is left alone.
export async function keepOnlyDataFiles(files) {
  const cache = await openDataCache(); if (!cache) return 0;
  const current = new Set(files.map((file) => addressOf(file))); let removed = 0;
  try { for (const request of await cache.keys()) if (!current.has(request.url) && !request.url.includes("/estimate/")) { await cache.delete(request); removed++; } } catch (error) { /* not important */ }
  return removed;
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

// Sends bytes through a packing or unpacking stream; gives what comes out, as a stream. Not by way of a Blob: WebKit reads one like a file, which
// is slow there, and "The I/O read operation failed", seen once while the machine was busy, may come from that. In portions, so that little waits in between.
const PORTION_BYTES = 262144;
export function sendThrough(stream, ...parts) {
  const writer = stream.writable.getWriter();
  (async () => {
    for (const part of parts) { const bytes = new Uint8Array(part.buffer || part, part.byteOffset || 0, part.byteLength); for (let at = 0; at < bytes.length; at += PORTION_BYTES) { await writer.ready; await writer.write(bytes.subarray(at, at + PORTION_BYTES)); } }
    await writer.close();
  })().catch(() => {});                                                          // a failure shows where the other end is read
  return stream.readable;
}

// Unpacks one stream piece by piece and hands each piece to write(bytes, position). Keeps no second copy of the stream.
export async function unpackStreamInto(container, name, write) {
  const stream = container.streams[name];
  if (!stream) throw new Error("A data file lacks the stream " + name);
  const stored = storedBytesOf(container, stream), expectedBytes = stream.count * stream.type.BYTES_PER_ELEMENT;
  if (!container.header.compressed) { write(stored, 0); return expectedBytes; }
  // By way of a Blob: tile files are large, and unpacked without it (sendThrough) they kept a worker from answering for seconds. When reading the Blob
  // fails, once more without it, from the beginning.
  try { return await into(new Blob([stored]).stream().pipeThrough(new DecompressionStream("deflate")), name, expectedBytes, write); }
  catch (error) { return into(sendThrough(new DecompressionStream("deflate"), stored), name, expectedBytes, write); }
}
async function into(unpacked, name, expectedBytes, write) {
  const reader = unpacked.getReader();
  let position = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (position + value.length > expectedBytes) throw new Error("The stream " + name + " is longer than announced");
    const { length } = value; write(value, position); position += length; release(value);    // write must copy what it wants to keep
  }
  if (position !== expectedBytes) throw new Error("The stream " + name + " is shorter than announced");
  return expectedBytes;
}

// Gives the memory of arrays back at once. Otherwise they wait until the browser cleans up, which on a computer with much memory it
// puts off for hundreds of megabytes. Only for arrays that nothing uses any more; older browsers leave them to the clean-up.
export function release(...arrays) {
  for (const array of arrays) if (array && array.byteLength && array.buffer.transfer) try { array.buffer.transfer(0); } catch (error) { /* memory of an engine cannot be handed on */ }
}

// Unpacks one stream into a new array of its number type.
export async function unpackStream(container, name) {
  const stream = container.streams[name];
  if (!stream) throw new Error("A data file lacks the stream " + name);
  const result = new stream.type(stream.count), bytes = new Uint8Array(result.buffer);
  await unpackStreamInto(container, name, (piece, position) => bytes.set(piece, position));
  return result;
}

// A list of whole numbers in which most are the one before plus 1 (regions/stations-map.bin): the file holds the steps (zigzag, the four
// bytes of all numbers apart, deflate at level 9), 31 KB instead of 2.2 MB. Older files hold the numbers themselves.
export async function numbersOfSteps(file) {
  const start = new Uint8Array(file, 0, 2);
  if (start[0] !== 0x78 || start[1] !== 0xDA) return new Int32Array(file);
  const bytes = new Uint8Array(await new Response(sendThrough(new DecompressionStream("deflate"), file)).arrayBuffer()), count = bytes.length / 4, numbers = new Int32Array(count);
  for (let at = 0, number = 0; at < count; at++) { const step = bytes[at] | (bytes[count + at] << 8) | (bytes[2 * count + at] << 16) | (bytes[3 * count + at] << 24); numbers[at] = number += (step >>> 1) ^ -(step & 1); }
  return numbers;
}
