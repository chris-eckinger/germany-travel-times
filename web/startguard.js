// The first script of the published page, inline in its head (a script that has to be loaded first would come too late). It is not a module.
// Safari and iPhones end a page that needs too much memory and load it again. While the page calculates, a mark lies in the tab; if it is
// still there at the next start, the browser ended the page:
//   - The first time the page starts the careful way (one engine, one tile worker, less kept: regionmap.js) and says so in one sentence.
//   - If the careful way is ended too, the visitor goes on in the previous version (classic/), which leads back here with "#new=1".
// How the page starts next: carefully until a careful visit has calculated to the end, then as always. If the page was ended twice within
// a week, it stays careful for 30 days after the last time. The places lie in localStorage and are there in every case.
// Tells main.js: globalThis.startMode = { isCareful, isAfterClosure }.
(function () {
  var KEY = "travel-times-v1", OLD_KEY = "germany-travel-times-v1", MARK = KEY + "-calculating", STOPPED = KEY + "-stopped", LONG_RUN = "-long-run", CAREFUL = KEY + "-careful";
  var DAY = 86400000, CLOSE_TOGETHER = 7 * DAY, STAYS_CAREFUL = 30 * DAY, STILL_BUSY = 5000;          // the most memory is needed just after the last value has come
  var mode = window.startMode = { isCareful: false, isAfterClosure: false }, tab = null, now = Date.now(), closures = {};
  try { if (/^Apple/.test(navigator.vendor || "") && !("userAgentData" in navigator) && !(window.CSS && CSS.supports("-moz-appearance", "none"))) tab = sessionStorage; } catch (error) { /* no storage */ }
  // { last, before: when the page was ended; isWell: a careful visit has calculated to the end since }
  function keepClosures() { try { localStorage.setItem(CAREFUL, JSON.stringify(closures)); } catch (error) { /* full: only this visit is careful */ } }
  function hasPlaces() { try { return JSON.parse(localStorage.getItem(KEY)).places.length > 0; } catch (error) { return false; } }
  if (tab) try {
    try { closures = JSON.parse(localStorage.getItem(CAREFUL)) || {}; } catch (error) { /* none */ }
    if (/(^#|&)new=1(?=&|$)/.test(location.hash)) {
      tab.removeItem(MARK); var rest = location.hash.replace(/(^#|&)new=1(?=&|$)/, "").replace(/^[#&]+/, "");
      history.replaceState(null, "", location.pathname + location.search + (rest ? "#" + rest : ""));
    }
    var mark = tab.getItem(MARK);
    if (mark) { tab.removeItem(MARK); closures = { last: now, before: closures.last || 0, isWell: false }; keepClosures(); }
    if (mark === "careful") {
      tab.setItem(STOPPED, "1");
      try {
        var view = localStorage.getItem(KEY), old = localStorage.getItem(OLD_KEY);
        if (view && view !== old) { if (old && !localStorage.getItem(OLD_KEY + "-before")) localStorage.setItem(OLD_KEY + "-before", old); localStorage.setItem(OLD_KEY, view); }
        if (tab.getItem(KEY + LONG_RUN)) tab.setItem(OLD_KEY + LONG_RUN, "yes");
      } catch (error) { /* full: the previous version opens with what it has */ }
      location.replace("classic/" + location.search + location.hash); return;
    }
    if (mark) { mode.isAfterClosure = true; tab.removeItem(KEY + LONG_RUN); }                          // a long list is calculated again too, the careful way
    mode.isCareful = mode.isAfterClosure || Boolean(closures.last && now - closures.last < STAYS_CAREFUL && (!closures.isWell || closures.last - closures.before < CLOSE_TOGETHER));
    tab.removeItem(STOPPED);
    var wasBusy = false, timer = 0;
    var clear = function () { clearTimeout(timer); timer = 0; tab.removeItem(MARK); };
    var look = function () {
      try {
        if (document.hidden) { clear(); return; }
        if (document.body && document.body.dataset.busy === "yes") { clearTimeout(timer); timer = 0; wasBusy = true; tab.setItem(MARK, mode.isCareful ? "careful" : "1"); }
        else if (wasBusy && !timer) timer = setTimeout(function () {
          clear(); wasBusy = false;
          if (mode.isCareful && closures.last && !closures.isWell && hasPlaces()) { closures.isWell = true; keepClosures(); }
        }, STILL_BUSY);
      } catch (error) { /* full */ }
    };
    document.addEventListener("readystatechange", function watch() { if (!document.body) return; document.removeEventListener("readystatechange", watch); new MutationObserver(look).observe(document.body, { attributes: true, attributeFilter: ["data-busy"] }); look(); });
    document.addEventListener("visibilitychange", look); addEventListener("pageshow", look); addEventListener("pagehide", clear);
  } catch (error) { /* no storage */ }
  // The places, lists and settings kept by the previous version are taken over once; its own copy stays.
  try { if (!localStorage.getItem(KEY) && localStorage.getItem(OLD_KEY)) localStorage.setItem(KEY, localStorage.getItem(OLD_KEY)); } catch (error) { /* no storage */ }
})();
