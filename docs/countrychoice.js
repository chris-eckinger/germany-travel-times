// Which countries besides Germany the visitor has switched on, kept in this browser only. Switching starts the page
// again: that frees the memory of what is switched off and needs no second way of loading. What must survive that start
// (the part of the map in view, the selected point) travels in the tab's own storage.
import { settings } from "./settings.js?v=427c06294e";

const CHOICE = settings.storageKey + "-countries", AFTER_START = settings.storageKey + "-after-switch", BUSY_MARK = settings.storageKey + "-countries-busy", AGREED = settings.storageKey + "-memory-agreed";

// { keys, closed: keys the page was working with when the device closed it, afterStart }. After such an end the page goes
// back to Germany alone, so that nobody is caught in a page that keeps closing.
export function readCountryChoice(keysOfLink) {
  let keys = [], closed = [], afterStart = null, isSwitchedOff = false;
  try {
    keys = JSON.parse(localStorage.getItem(CHOICE) || "[]");
    if (!Array.isArray(keys)) keys = [];
    isSwitchedOff = localStorage.getItem(CHOICE) !== null && !keys.length;
    afterStart = JSON.parse(sessionStorage.getItem(AFTER_START) || "null"); sessionStorage.removeItem(AFTER_START);
    const mark = sessionStorage.getItem(BUSY_MARK); sessionStorage.removeItem(BUSY_MARK);
    if (mark) { closed = mark.split(","); keys = []; keepCountryChoice(keys); localStorage.removeItem(AGREED); }
  } catch (error) { /* no storage: only what the link names */ }
  if (afterStart && Array.isArray(afterStart.keys) && !closed.length) keys = afterStart.keys;
  const chosen = keys.slice();
  if (!closed.length) keys = [...new Set([...keys, ...(keysOfLink || [])])];
  return { keys: keys.filter((key) => typeof key === "string"), chosen: chosen.filter((key) => typeof key === "string"), closed, afterStart, isSwitchedOff };       // isSwitchedOff: other countries were on once and all went off again, by hand or after such an end; chosen: without those only the link names
}
export function keepCountryChoice(keys) { try { localStorage.setItem(CHOICE, JSON.stringify(keys)); } catch (error) { /* no storage */ } }
export function forgetCountryChoice() { try { localStorage.removeItem(CHOICE); } catch (error) { /* no storage */ } }
// The memory the visitor agreed to on this device, so that the page asks again only for more than that; it ends when the device closes the page.
export function agreedMegabytes() { try { return Number(localStorage.getItem(AGREED)) || 0; } catch (error) { return 0; } }
export function keepAgreedMegabytes(megabytes) { try { localStorage.setItem(AGREED, String(Math.max(agreedMegabytes(), Math.ceil(megabytes)))); } catch (error) { /* no storage */ } }
export function keepForNextStart(content) { try { sessionStorage.setItem(AFTER_START, JSON.stringify(content)); } catch (error) { /* no storage */ } }

// The mark "this tab is loading or calculating with other countries right now". It goes when the work is done and when the
// page is left or out of sight, so only a page closed under the work leaves it behind.
let isMarked = false;
export function markCountriesBusy(keys, isBusy) {
  const mark = isBusy && keys.length > 0 && document.visibilityState !== "hidden";
  if (mark === isMarked) return;
  isMarked = mark;
  try { if (mark) sessionStorage.setItem(BUSY_MARK, keys.join(",")); else sessionStorage.removeItem(BUSY_MARK); } catch (error) { /* no session storage */ }
}
