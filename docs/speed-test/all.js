// Trial: how long the real page takes on this device with all countries and with Germany alone. Visits in a frame, one line of result.
import { settings } from "../settings.js";
const element = (id) => document.getElementById(id), pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)), LIMIT = 180000;
globalThis.testCacheName = settings.dataCacheName;
const POINTS = [["Berlin", 52.525, 13.369], ["Cologne", 50.943, 6.959], ["Munich", 48.140, 11.558]];
// The yardstick stays the same for good: the page as it was on 23 December 2026 at 08:07 UTC, when the goal was set (folder reference), with Germany alone.
const VISITS = [["yardstick, first", "reference", 1], ["yardstick", "reference", 1], ["all countries, first", "on", 1], ["all countries", "on", 1], ["yardstick, 3 places", "reference", 3], ["all countries, 3 places", "on", 3],
  ["3 places, one engine each", "on&engines=place", 3], ["3 places, one engine each at once", "on&engines=together", 3]];
function deviceText() {
  const agent = navigator.userAgent, system = (agent.match(/iPhone|iPad|Android [\d.]+|Mac OS X|Windows|Linux/) || ["?"])[0], browser = (agent.match(/(?:Edg|OPR|SamsungBrowser|FxiOS|Firefox|CriOS|Chrome|Version)\/\d+(\.\d+)?/) || ["?"])[0];
  return `${system} ${browser}, ${navigator.hardwareConcurrency || "?"} cores, ${navigator.deviceMemory ? navigator.deviceMemory + " GB or more, " : ""}${innerWidth}x${innerHeight}`;
}
async function visit(everywhere, placeCount) {
  const kept = { places: POINTS.slice(0, placeCount).map(([name, latitude, longitude]) => ({ name, weight: 1, point: [Math.round(latitude * 1e7), Math.round(longitude * 1e7)] })), direction: "from", prepareViews: false };
  globalThis.testKept = { [settings.storageKey]: JSON.stringify(kept) };
  const frame = document.createElement("iframe"), started = performance.now(), seconds = () => ((performance.now() - started) / 1000).toFixed(1);
  frame.src = everywhere === "reference" ? "frame.html?version=reference" : "frame.html#trials=1&everywhere=" + everywhere; element("frame").replaceChildren(frame);
  let ready = "", coloured = "", first = "";
  try {
    while (performance.now() - started < LIMIT) {
      await pause(50);
      const page = frame.contentWindow && frame.contentWindow.germanyTravelTimes; if (!page || !page.tiles) continue;
      if (!ready) ready = seconds();
      if (!coloured && (page.tilesAhead() > 0 || page.countedPlaces() >= 1)) coloured = seconds();
      if (!first && page.countedPlaces() >= 1) first = seconds();
      if (page.countedPlaces() >= placeCount && page.isComplete()) {
        const countries = 1 + (page.countries() ? page.countries().keys.length : 0);
        return `${countries} ${countries === 1 ? "country" : "countries"}, map ${ready} s, view coloured ${coloured} s, ${placeCount > 1 ? `first place ${first} s, ` : ""}finished ${seconds()} s`;
      }
    }
    return `NOT FINISHED after ${LIMIT / 1000} s (map ${ready || "-"}, first place ${first || "-"})`;
  } finally { frame.remove(); }
}
element("go").onclick = async () => {
  element("go").hidden = true; element("line").hidden = true;
  let awake = null, hidden = false; try { awake = await navigator.wakeLock.request("screen"); } catch { /* not every browser */ }
  document.addEventListener("visibilitychange", () => { if (document.hidden) hidden = true; });
  const parts = ["A3", new Date().toISOString().slice(0, 16), deviceText()];
  for (const [at, [name, everywhere, placeCount]] of VISITS.entries()) {
    element("text").textContent = `${at + 1} of ${VISITS.length}: ${name}…`;
    try { parts.push(`${name}: ${await visit(everywhere, placeCount)}`); } catch (error) { parts.push(`${name} FAILED: ${String((error && error.message) || error).slice(0, 90)}`); }
    await pause(1500);                                                       // the browser gives the memory of the last visit back
  }
  if (hidden) parts.push("PAGE WAS IN THE BACKGROUND");
  if (awake) awake.release().catch(() => {});
  const line = parts.join(" · "); globalThis.testLine = line;
  element("text").textContent = "Done. Please copy this line and send it."; element("line").textContent = line; element("line").hidden = false;
  element("go").textContent = "Copy the line"; element("go").hidden = false; element("go").onclick = async () => { try { await navigator.clipboard.writeText(line); element("go").textContent = "Copied"; } catch { element("text").textContent = "Copying did not work: please mark the line and copy it."; } };
};
