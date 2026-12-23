// Before the click (trial "ahead"): what the visitor is likely to ask for next is worked out while nothing else is open.
// Nothing of it shows before it is asked for. In this order: the tapped tile or the first search suggestion, then the other
// direction of the places that count. What the visitor asks for always goes first (searchNext in regionmap.js).
import { settings } from "./settings.js";

// Not on phones, with data saving, on a mobile or slow connection, or on a battery that is running low.
export function createAhead({ regionMap, isOn }) {
  const wishes = { place: [], direction: [] }; let timer = 0, battery = null, isMovedByHand = false;
  if (isOn() && navigator.getBattery) navigator.getBattery().then((found) => { battery = found; }).catch(() => { /* not told */ });
  function isAllowed() {
    const connection = navigator.connection || {};
    return isOn() && !regionMap.limits.isPhone && !document.hidden && !connection.saveData && connection.type !== "cellular" && !/2g|3g/.test(connection.effectiveType || "")
      && !(battery && !battery.charging && battery.level < settings.ahead.lowestBatteryShare);
  }
  const send = () => { if (!isMovedByHand) regionMap.prepare(isAllowed() ? [...wishes.place, ...wishes.direction] : []); };
  const later = (milliseconds) => { clearTimeout(timer); if (isOn()) timer = setTimeout(send, milliseconds); };
  const same = (one, other) => one.map((job) => job.key).join("\n") === other.map((job) => job.key).join("\n");
  return {
    // The tapped tile or the first suggestion; null: there is none any more.
    place(job) { const next = job ? [job] : []; if (same(next, wishes.place)) return; wishes.place = next; if (!job) { clearTimeout(timer); if (isOn()) send(); } else later(settings.ahead.pauseAfterTap); },
    // The view is complete: the places that count, in the other direction.
    direction(jobs) { wishes.direction = jobs.length <= settings.ahead.mostPlaces ? jobs : []; isMovedByHand = false; later(settings.ahead.pauseAfterView); },
    // The visitor moves the map: the device is theirs until the new view is complete.
    movedByHand() { if (!isOn()) return; clearTimeout(timer); isMovedByHand = true; regionMap.prepare([]); },
  };
}
