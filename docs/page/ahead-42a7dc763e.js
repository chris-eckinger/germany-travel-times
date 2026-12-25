// The other direction, worked out before it is asked for, so that pressing "to" or "from" shows the finished map at once. Nothing of it shows
// until then. It begins only when the map is complete and nobody has touched anything for a moment; whatever the visitor does stops it at once.
// It loads next to nothing: the timetables that are here hold both directions. The work itself is in regionmap.js (prepare).
import { settings } from "./settings-42a7dc763e.js?v=42a7dc763e";

// jobsOfOtherDirection(): the places that count, in the other direction. isAdopting(event): the visitor asks for just that, so it goes on.
export function createAhead({ regionMap, jobsOfOtherDirection, isAdopting }) {
  const { ahead } = settings, connection = navigator.connection, isTouched = Boolean(globalThis.matchMedia && matchMedia("(pointer: coarse)").matches);
  let timer = 0, battery = null, tries = 0, triedFor = "", asked = [], isDown = false;
  if (navigator.getBattery) navigator.getBattery().then((found) => { battery = found; }).catch(() => { /* not told */ });
  // How many places may be prepared here. A phone or tablet that does not tell its memory and its connection (iPhones do not) prepares nothing.
  function mostPlaces() {
    if (document.hidden || navigator.deviceMemory && navigator.deviceMemory <= ahead.littleMemoryGigabytes) return 0;
    if (connection && (connection.saveData || connection.type === "cellular" || /2g|3g/.test(connection.effectiveType || ""))) return 0;
    if (battery && !battery.charging && battery.level < ahead.lowestBatteryShare) return 0;
    if (isTouched || regionMap.limits.isPhone) return navigator.deviceMemory && connection && /wifi|ethernet/.test(connection.type || "") && battery ? ahead.mostPlacesOnPhones : 0;
    return ahead.mostPlaces;
  }
  const later = (milliseconds) => { clearTimeout(timer); timer = setTimeout(begin, milliseconds); };
  function begin() {
    if (isDown || !regionMap.state.isDone) return;               // a map that is not complete says so when it is
    const jobs = jobsOfOtherDirection(), name = jobs.map((job) => job.key).join("\n"); if (name !== triedFor) { triedFor = name; tries = 0; }
    if (!jobs.length || jobs.length > mostPlaces() || regionMap.isPrepared(jobs) || tries >= ahead.mostTries) return;       // somebody who is busy with the map: not again and again
    tries++; asked = jobs; regionMap.prepare(jobs);
  }
  const stop = (event) => { if (event && isAdopting(event)) return; if (asked.length && regionMap.isPrepared(asked)) tries = 0; regionMap.stopPreparing(); later(ahead.pauseAfterAction); };
  for (const name of ["pointerdown", "wheel", "keydown", "touchstart"]) addEventListener(name, (event) => { if (name === "pointerdown") isDown = true; stop(event); }, { capture: true, passive: true });
  for (const name of ["pointerup", "pointercancel"]) addEventListener(name, () => { isDown = false; later(ahead.pauseAfterAction); }, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => stop());
  if (connection && connection.addEventListener) connection.addEventListener("change", () => { if (!mostPlaces()) regionMap.stopPreparing(); });
  return { viewIsComplete() { later(ahead.pauseAfterView); } };
}
