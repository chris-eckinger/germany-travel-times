// The files of the street map (its description, tiles, letters and signs) come from a server of its own. The map library asks for each of them once: a single one
// that fails or never answers leaves the street map out for the whole visit, without a word. Here each is asked for again until it is there or no longer needed.
const NAME = "streets", SILENCES = [8000, 12000, 20000], PAUSES = [500, 2000, 5000, 10000, 20000, 30000], TURNS_BEFORE_WORD = 2, RELIEF_WAITS = 8000;
let heardAt = 0;                                    // when anything of the street map arrived: on a slow line one file may have to wait for the others
let tilesOpen = 0, relief = [];
const last = (list, at) => list[Math.min(at, list.length - 1)], stopped = () => new DOMException("no longer needed", "AbortError");
// Ends early when the device is connected again, and when the file is no longer needed.
const pause = (milliseconds, signal) => new Promise((resolve) => {
  const end = () => { clearTimeout(timer); removeEventListener("online", end); if (signal) signal.removeEventListener("abort", end); resolve(); }, timer = setTimeout(end, milliseconds);
  addEventListener("online", end); if (signal) signal.addEventListener("abort", end);
});
async function once(address, signal, turn) {
  const control = new AbortController(), stop = () => control.abort(); let own = performance.now();
  if (signal) signal.addEventListener("abort", stop);
  const watch = setInterval(() => { if (performance.now() - Math.max(own, heardAt) > last(SILENCES, turn)) control.abort(); }, 500);
  try {
    const answer = await fetch(address, { signal: control.signal, credentials: "omit", referrerPolicy: "no-referrer", cache: turn ? "reload" : "default" });
    if (!answer.ok) throw Object.assign(new Error("status " + answer.status), { isFinal: answer.status >= 400 && answer.status < 500 && answer.status !== 408 && answer.status !== 429 });
    const pieces = []; if (answer.body) for (const reader = answer.body.getReader(); ;) { const { done, value } = await reader.read(); own = heardAt = performance.now(); if (done) break; pieces.push(value); }
    return { data: await new Blob(pieces).arrayBuffer(), cacheControl: answer.headers.get("cache-control"), expires: answer.headers.get("expires") };
  } finally { clearInterval(watch); if (signal) signal.removeEventListener("abort", stop); }
}
// tell(false) when a file keeps failing, tell(true) when one arrives after that.
let isSilent = false;
async function bring(address, signal, tell) {
  for (let turn = 0; ; turn++) {
    try { const found = await once(address, signal, turn); if (isSilent) { isSilent = false; tell(true); } return found; }
    catch (error) {
      if (signal && signal.aborted) throw stopped(); if (error.isFinal) throw error;
      if (turn + 1 >= TURNS_BEFORE_WORD && !isSilent) { isSilent = true; tell(false); }
      await pause(last(PAUSES, turn), signal); if (signal && signal.aborted) throw stopped();
    }
  }
}
export const bringStyle = async (address, tell) => JSON.parse(new TextDecoder().decode((await bring(address, null, tell)).data));
// The shading of the hills is the least of it: it comes behind the first tiles.
const letReliefGo = () => { for (const go of relief.splice(0)) go(); };
export function openStreets(maplibregl, styleAddress, tell) {
  const server = new URL(styleAddress).origin + "/";
  maplibregl.addProtocol(NAME, async ({ url, type }, { signal }) => {
    const address = url.slice(NAME.length + 3), isTile = address.endsWith(".pbf") && !address.includes("/fonts/"), isRelief = address.includes("/natural_earth/");
    if (isRelief && tilesOpen) await new Promise((resolve) => { relief.push(resolve); setTimeout(resolve, RELIEF_WAITS); });
    if (signal.aborted) throw stopped();
    if (isTile) tilesOpen++;
    try { const found = await bring(address, signal, tell); return type === "json" ? { ...found, data: JSON.parse(new TextDecoder().decode(found.data)) } : found; }
    finally { if (isTile && !--tilesOpen) letReliefGo(); }
  });
  return (url) => (url.startsWith(server) ? { url: NAME + "://" + url } : undefined);
}
