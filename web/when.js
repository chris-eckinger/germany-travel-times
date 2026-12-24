// Trial "when": the trip picker. One line says when ("Leave 17:00 ± 1 h · Mon–Thu"), it opens a sheet with Any time | Leave now | Leave at | Arrive by, the kind of day, and the hour
// with the hours around it. The hours are those of setting off (or of arriving); a stretch is { from, length }, it may run over midnight. While the picker is on, its own parts of
// the day stand in for the visitor's, which stay as they are (main.js: settleWhen). This file draws it and does its sums; it changes nothing by itself.
const HOURS = 24, clock = (hour) => (hour % HOURS) + ":00", lastMinute = ({ from, length }) => (from + length - 1) % HOURS + ":59";      // the hour 18 lasts until 18:59; "to 19:00" made people wonder at ± 1 h around 17:00
export const hoursOf = (from, length) => Array.from({ length }, (_, at) => (from + at) % HOURS);
// "Any time" alone has a weight: without a part chosen the average is that of its hours, every hour alike. The others are there for the card, which names those that stand out.
export const START_HOURS = hoursOf(6, 15);               // 6 to 20: practically the map of the page without the trial (trials/interface/when/start-hours.md)
export const WHEN_DAYPARTS = [{ name: "Any time", hours: START_HOURS, weight: 1, isWhole: true }, { name: "Morning", hours: hoursOf(6, 5), weight: 0 }, { name: "Daytime", hours: hoursOf(11, 7), weight: 0 }, { name: "Evening", hours: hoursOf(18, 5), weight: 0 }, { name: "Night", hours: hoursOf(23, 7), weight: 0 }];
const PRESETS = WHEN_DAYPARTS.filter((part) => !part.isWhole), SPREADS = [0, 1, 2, 3];
const sorted = (hours) => [...new Set(hours)].sort((one, other) => one - other);
export const sameHours = (one, other) => sorted(one).join() === sorted(other).join();
export const cleanHours = (hours) => sorted((Array.isArray(hours) ? hours : []).filter((hour) => Number.isInteger(hour) && hour >= 0 && hour < HOURS));
// The stretches in which the hours lie, in the order of the clock; one over midnight comes last.
export function stretchesOf(hours) {
  const has = new Set(hours); if (has.size === HOURS) return [{ from: 0, length: HOURS }];
  return sorted(hours).filter((hour) => !has.has((hour + HOURS - 1) % HOURS)).map((from) => { let length = 1; while (has.has((from + length) % HOURS)) length++; return { from, length }; });
}
// In the address: "6-10", "23-5", "7-8.17-18": first and last hour of setting off.
export const hoursInAddress = (hours) => stretchesOf(hours).map(({ from, length }) => from + "-" + (from + length - 1) % HOURS).join(".");
export function hoursFromAddress(text) {
  const parts = String(text || "").split(".").map((part) => /^(\d{1,2})-(\d{1,2})$/.exec(part)); if (!parts.every((part) => part && part[1] < HOURS && part[2] < HOURS)) return null;
  return cleanHours(parts.flatMap(([, first, last]) => hoursOf(Number(first), (last - first + HOURS) % HOURS + 1)));
}
export const nameOfHours = (hours, isArriving) => { const all = stretchesOf(hours); return !all.length ? "no hour" : all[0].length === HOURS ? "day and night" : (isArriving ? "arriving " : "leaving ") + all.map((one) => clock(one.from) + "\u2013" + (isArriving ? clock(one.from + one.length) : lastMinute(one))).join(", "); };
const DAY_WORDS = { weekday: "Monday to Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday" };
export function whenInWords(hours, kindOfDay, isArriving) {
  const all = stretchesOf(hours), day = ", " + (DAY_WORDS[kindOfDay] || kindOfDay); if (!all.length) return "No hour is chosen, so the map has no times.";
  return (isArriving ? "There " : "Setting off ") + (all[0].length === HOURS ? "at any hour, day and night" : isArriving ? "between " + all.map((one) => clock(one.from) + " and " + clock(one.from + one.length)).join(", or between ") : "from " + all.map((one) => clock(one.from) + " to " + lastMinute(one)).join(", or from ")) + day;
}
// One stretch of an odd number of hours has a middle hour: { middle, spread }; anything else, such as hours with gaps, null. Whoever has to be there by 17:00 can be early, never late:
// for arriving the hours reach only backwards, "middle" is the last one, and any length will do.
function aroundOf(hours, isArriving) { const all = stretchesOf(hours), { from, length } = all[0] || {}; if (isArriving) return all.length === 1 && length < HOURS ? { middle: (from + length - 1) % HOURS, spread: length - 1 } : null; return all.length === 1 && length % 2 && length < HOURS ? { middle: (from + (length - 1) / 2) % HOURS, spread: (length - 1) / 2 } : null; }
export const hoursAround = (middle, spread, isArriving) => (isArriving ? hoursOf((middle - spread + 2 * HOURS) % HOURS, spread + 1) : hoursOf((middle - spread + 2 * HOURS) % HOURS, 2 * spread + 1));
// "Arrive by 9:00" is the hour before it, between 8:00 and 9:00; "Leave at 9:00" the hour after it.
const shownHour = (middle, isArriving) => (middle + (isArriving ? 1 : 0)) % HOURS, hourMeant = (shown, isArriving) => (shown - (isArriving ? 1 : 0) + HOURS) % HOURS;
const spreadWords = (spread, isArriving) => (isArriving ? spread + 1 + " h early" : spread ? "± " + spread + " h" : "Exact hour");      // the hour 16 is "by 17:00, up to 1 h early": two readers wondered at "1 h earlier" for two hours
export function whenInLine({ hours, kindLabel, isNow, isOwn, isArriving }) {
  const around = aroundOf(hours, isArriving), all = stretchesOf(hours);
  return (isOwn ? "Your own hours" : isNow ? "Leave now" : !isArriving && sameHours(hours, START_HOURS) ? "Any time except night" : !all.length ? "No hour chosen" : (isArriving ? "Arrive " : "Leave ") + (around && isArriving && !around.spread ? "by " + clock(around.middle + 1) : around && !isArriving && around.spread <= 3 ? clock(around.middle) + (around.spread ? " " + spreadWords(around.spread) : "") : all[0].length === HOURS ? "day and night" : all.map((one) => clock(one.from) + "\u2013" + (isArriving ? clock(one.from + one.length) : lastMinute(one))).join(", "))) + " · " + kindLabel;
}

const make = (tag, className, text) => { const one = document.createElement(tag); if (className) one.className = className; if (text) one.textContent = text; return one; };
const button = (text, className) => { const one = make("button", className, text); one.type = "button"; return one; };
const press = (one, isOn) => { one.classList.toggle("on", isOn); one.setAttribute("aria-pressed", String(isOn)); };
const CLOCK = "<svg width=\"20\" height=\"20\" viewBox=\"0 0 20 20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" aria-hidden=\"true\"><circle cx=\"10\" cy=\"10\" r=\"7.6\"/><path d=\"M10 5.6V10l3 2\"/></svg>";

// The 24 hours to turn: a column on phones, a row on laptops (style.css: --seen cells are in view). They stand there three times in a row and the view goes back to the middle ones at rest,
// so it turns on over midnight. The hour in the middle is the chosen one; the band behind it covers the hours that count. turned(hour) while it turns, rested(), picked(hour) for a tap.
function hourDial({ turned, rested, picked, turning }) {
  const box = make("div"), band = make("i"), roll = make("div"), input = make("input"), cells = []; box.id = "whenDial"; band.id = "whenBand"; roll.id = "whenRoll"; input.id = "whenHour";
  Object.assign(input, { type: "range", min: "-1", max: "24", step: "1" }); input.dataset.set = "yes"; roll.setAttribute("aria-hidden", "true"); roll.tabIndex = -1;
  for (let at = 0; at < 3 * HOURS; at++) { const cell = make("span", "", String(at % HOURS)); cell.append(make("em", "", ":00")); cell.dataset.hour = String(at % HOURS); cells.push(cell); roll.append(cell); }
  box.append(band, roll, input);
  let isRow = false, size = 0, half = 0, last = 0, set = -1, timer = 0, isHeld = false, drag = null, wheeled = 0;
  const place = () => (isRow ? roll.scrollLeft : roll.scrollTop), goTo = (at) => { if (isRow) roll.scrollLeft = at; else roll.scrollTop = at; set = place(); }, middleCell = () => Math.round(place() / size) + half;
  const measure = () => { isRow = getComputedStyle(roll).flexDirection === "row"; const one = cells[0].getBoundingClientRect(), all = roll.getBoundingClientRect(); size = isRow ? one.width : one.height; half = size ? Math.round(((isRow ? all.width : all.height) / size - 1) / 2) : 0; return size > 0; };
  // A busy page hears of the last movement late: what the dial shows counts, so it is only at rest when it stands where it stood and that hour is known.
  const follow = () => { const hour = middleCell() % HOURS; if (hour !== last) { last = hour; turned(hour); return true; } return false; };
  const REST = "onscrollend" in window ? 1000 : 160, stopSoon = (wait = REST) => { clearTimeout(timer); const stood = place(); timer = setTimeout(() => { if (isHeld || drag) { timer = 0; return; } if (Math.abs(place() - stood) >= 1 || follow()) { stopSoon(160); return; } timer = 0; if (measure()) goTo((HOURS + last - half) * size); turning(false); rested(); }, wait); };
  roll.addEventListener("scroll", () => { if (!size || Math.abs(place() - set) < 1) return; set = -1; turning(true); stopSoon(); if (follow()) stopSoon(); }, { passive: true }); roll.addEventListener("scrollend", () => { if (set < 0) stopSoon(60); }, { passive: true });
  roll.addEventListener("touchstart", () => { isHeld = true; }, { passive: true }); for (const end of ["touchend", "touchcancel"]) roll.addEventListener(end, () => { isHeld = false; if (set < 0) stopSoon(300); }, { passive: true });
  roll.onclick = (event) => { const cell = event.target.closest("[data-hour]"); if (cell && !(drag && drag.isMoved)) picked(Number(cell.dataset.hour)); };
  // A mouse cannot push what scrolls, so it is done here; its wheel goes hour by hour.
  roll.onpointerdown = (event) => { if (event.pointerType !== "mouse" || event.button) return; event.preventDefault(); input.focus({ preventScroll: true }); drag = { from: isRow ? event.clientX : event.clientY, at: place(), isMoved: false }; };
  roll.onpointermove = (event) => { if (!drag) return; const by = (isRow ? event.clientX : event.clientY) - drag.from; if (!drag.isMoved) { if (Math.abs(by) < 5) return; drag.isMoved = true; roll.classList.add("isDragged"); try { roll.setPointerCapture(event.pointerId); } catch (error) { /* gone already */ } } if (isRow) roll.scrollLeft = drag.at - by; else roll.scrollTop = drag.at - by; };
  roll.onpointerup = roll.onpointercancel = () => { const wasMoved = drag && drag.isMoved; roll.classList.remove("isDragged"); if (wasMoved) { stopSoon(); setTimeout(() => { drag = null; stopSoon(); }); } else drag = null; };
  box.addEventListener("wheel", (event) => { if (!isRow || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return; event.preventDefault(); wheeled += event.deltaMode ? 100 * Math.sign(event.deltaY) : event.deltaY; if (Math.abs(wheeled) < 40) return; picked((last + Math.sign(wheeled) + HOURS) % HOURS); wheeled = 0; }, { passive: false });
  input.oninput = () => picked((Number(input.value) + HOURS) % HOURS);
  // hours: those of the cells that count; spread: null if they do not lie evenly around the middle one.
  return { box, input, draw: (middle, hours, spread, isBackwards) => {
    if (!measure()) return; const isTurning = Boolean(timer || isHeld || drag);
    // Chosen elsewhere: it goes there. While it turns by itself, never.
    if (middle !== last || !isTurning && (set < 0 || middleCell() % HOURS !== middle)) { clearTimeout(timer); timer = 0; turning(false); goTo((HOURS + middle - half) * size); } last = middle; input.value = String(middle);
    band.hidden = spread === null; band.style.setProperty("--before", String((spread || 0) + (isBackwards ? 1 : 0))); band.style.setProperty("--after", String(isBackwards ? 0 : spread || 0)); roll.classList.toggle("isUneven", spread === null);
    cells.forEach((cell, at) => { const hour = at % HOURS; cell.className = (hours.includes(hour) || isBackwards && hours.includes((hour + 1) % HOURS) ? "in" : "") + (hour === middle && spread !== null ? " middle" : ""); });
  } };
}

// box: an empty element that stays; the sheet lies in it, or in the body when it opens over the map. acts: { move(hours) while it turns, rest() afterwards, choose(hours), day(key), now(), own(), arrive(isOn, hours), hourNow(), toggled() }.
// Returns { draw(view), open(), close(), isOpen(), notes, fold }, view: { days: [{ key, label }], kindOfDay, hours, isNow, isOwn, hasOwn, isArriving, whyNoArriving, isInside }.
export function tripPicker(box, acts) {
  const line = button("", ""), lineText = make("b"), arrow = make("span", "arrow", "\u25be"), sheet = make("div"), tabs = make("div"), soon = make("div", "note"), days = make("div"), turn = make("div"), spreads = make("div"), presets = make("div"), more = make("div"), grid = make("div", "hourButtons"), notes = make("div"), foot = make("div"), words = make("div"), done = button("Done");
  line.id = "whenLine"; sheet.id = "whenSheet"; tabs.id = "whenTabs"; soon.id = "whenSoon"; days.id = "whenDays"; turn.id = "whenTurn"; spreads.id = "whenSpreads"; presets.id = "whenPresets"; more.id = "whenMore"; notes.id = "whenNotes"; foot.id = "whenFoot"; words.id = "whenWords"; done.id = "whenDone";
  line.innerHTML = CLOCK; line.append(lineText, arrow); line.setAttribute("aria-expanded", "false"); line.setAttribute("aria-controls", "whenSheet"); sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", "When do you travel?"); sheet.hidden = true;
  for (const [one, label] of [[tabs, "Leave or arrive"], [days, "Kind of day"], [spreads, "How many hours around it"], [presets, "Part of the day"], [grid, "Single hours"]]) { one.setAttribute("role", "group"); one.setAttribute("aria-label", label); }
  words.setAttribute("role", "status"); soon.setAttribute("role", "status"); soon.hidden = more.hidden = true;
  let view = null, isOpen = false, lastHours = null, placeNow = "";
  const choose = (hours) => { soon.hidden = true; acts.choose(hours); }, spreadNow = () => { const around = aroundOf(view.hours, view.isArriving); return around && around.spread <= 3 && !view.isNow ? around.spread : 1; }, atHour = (shown) => hoursAround(hourMeant(shown, view.isArriving), spreadNow(), view.isArriving);
  const isAny = () => !view.isOwn && !view.isNow && !view.isArriving && sameHours(view.hours, START_HOURS), isTurning = () => !view.isOwn && !view.isNow && !isAny();
  const dial = hourDial({ turned: (hour) => acts.move(atHour(hour)), rested: () => acts.rest(), picked: (hour) => choose(atHour(hour)), turning: (isOn) => sheet.classList.toggle("isTurning", isOn) });
  const wanted = (isArriving) => (lastHours ? lastHours : hoursAround(acts.hourNow(), isArriving ? 0 : 1, isArriving));
  // From "Leave at 17:00" to "Arrive by 17:00" and back: the time in large stays.
  const asOther = (isArriving) => { const around = aroundOf(view.hours, view.isArriving); return around ? hoursAround(hourMeant(shownHour(around.middle, view.isArriving), isArriving), Math.min(3, Math.max(0, around.spread + (isArriving ? -1 : 1))), isArriving) : view.hours; };
  const tabOnes = [["any", "Any time", () => choose([...START_HOURS])], ["now", "Leave now", () => { soon.hidden = true; acts.now(); }], ["leave", "Leave at", () => { if (view.isArriving) acts.arrive(false, asOther(false)); else if (!isTurning()) choose(wanted()); }],
    ["arrive", "Arrive by", () => { if (view.whyNoArriving) { soon.textContent = view.whyNoArriving; soon.hidden = !soon.hidden; } else if (!view.isArriving) acts.arrive(true, isTurning() ? asOther(true) : wanted(true)); }]].map(([key, label, act]) => { const one = button(label); one.dataset.value = key; one.onclick = act; tabs.append(one); return one; });
  const spreadOnes = SPREADS.map((spread) => { const one = button(spreadWords(spread)); one.onclick = () => { const around = aroundOf(view.hours, view.isArriving), all = stretchesOf(view.hours); choose(hoursAround(around ? around.middle : all.length ? (all[0].from + Math.floor(all[0].length / 2)) % HOURS : 12, spread, view.isArriving)); }; spreads.append(one); return one; });
  const presetOnes = PRESETS.map(({ name, hours }) => { const one = button(name); one.onclick = () => choose([...hours]); presets.append(one); return { one, hours }; }), moreButton = button("More"); presets.append(moreButton); moreButton.id = "whenMoreButton"; moreButton.setAttribute("aria-controls", "whenMore");
  moreButton.onclick = () => { more.hidden = !more.hidden; draw(view); if (!more.hidden) more.scrollIntoView({ block: "nearest" }); };
  for (let hour = 0; hour < HOURS; hour++) { const one = button(String(hour).padStart(2, "0")); one.title = clock(hour) + " to " + clock(hour + 1); one.setAttribute("aria-label", one.title); one.onclick = () => choose(view.hours.includes(hour) ? view.hours.filter((other) => other !== hour) : [...view.hours, hour]); grid.append(one); }
  const own = button("Your parts of the day, with weights", "quiet"); own.id = "whenOwn"; own.onclick = () => acts.own(); more.append(make("div", "note", "Single hours, also with gaps:"), grid, own);
  turn.append(dial.box, spreads); foot.append(words, done); sheet.append(tabs, soon, days, turn, presets, more, notes, foot); box.append(line, sheet);

  const isPhone = matchMedia("(max-width: 700px)");
  function settle() {                                     // where the sheet lies: from below on phones, beside the panel, or under its line
    const place = isPhone.matches ? "phone" : view && view.isInside ? "inside" : "beside", home = place === "inside" ? box : document.body; if (place !== placeNow) { placeNow = place; sheet.dataset.place = place; } if (sheet.parentElement !== home) home.append(sheet);
    sheet.style.left = sheet.style.top = ""; if (place !== "beside" || !isOpen) return;
    const from = line.getBoundingClientRect(), side = line.closest("#side"); sheet.style.left = (side ? side.getBoundingClientRect().right : from.right) + 10 + "px"; const legend = document.getElementById("legend"), free = legend && legend.checkVisibility() ? legend.getBoundingClientRect().top : innerHeight, high = sheet.offsetHeight + 10; sheet.style.top = Math.max(10, Math.min(from.top - 60, (free > high + 10 ? free : innerHeight) - high)) + "px";      // the legend stays in view where there is room
  }
  function toggle(isWanted, keepsFocus) { if (isOpen === isWanted) return; isOpen = isWanted; sheet.hidden = !isOpen; soon.hidden = true; line.setAttribute("aria-expanded", String(isOpen)); line.classList.toggle("isOpen", isOpen); if (!isOpen) more.hidden = true; acts.toggled(); if (view) draw(view); if (isOpen && placeNow === "inside") sheet.scrollIntoView({ block: "nearest" }); if (!keepsFocus) (isOpen ? tabs.querySelector(".on") || tabs.firstChild : line).focus({ preventScroll: true }); }
  line.onclick = () => toggle(!isOpen); done.onclick = () => toggle(false); sheet.addEventListener("keydown", (event) => { if (event.key === "Escape") { event.stopPropagation(); toggle(false); } }); addEventListener("resize", () => { if (view) draw(view); });
  function draw(next) {
    view = next; const { hours, kindOfDay, isNow, isOwn, isArriving } = view, around = aroundOf(hours, isArriving), all = stretchesOf(hours), day = view.days.find((one) => one.key === kindOfDay), isTurned = isTurning(); if (isTurned && hours.length) lastHours = [...hours];
    const text = whenInLine({ ...view, kindLabel: day ? day.label : kindOfDay }); if (lineText.textContent !== text) { lineText.textContent = text; line.setAttribute("aria-label", "When: " + text); } if (!isOpen) return; settle();
    if (days.childElementCount !== view.days.length) { days.textContent = ""; for (const { key, label } of view.days) { const one = button(label); one.dataset.value = key; one.title = DAY_WORDS[key] || ""; one.onclick = () => acts.day(key); days.append(one); } }
    for (const one of days.children) press(one, one.dataset.value === kindOfDay);
    const tab = isOwn ? "" : isNow ? "now" : isAny() ? "any" : isArriving ? "arrive" : "leave"; for (const one of tabOnes) press(one, one.dataset.value === tab); tabOnes[3].classList.toggle("isWaiting", Boolean(view.whyNoArriving)); if (view.whyNoArriving) tabOnes[3].setAttribute("aria-disabled", "true"); else tabOnes[3].removeAttribute("aria-disabled");
    turn.hidden = !isTurned; presets.hidden = isNow; for (const { one, hours: ofIt } of presetOnes) press(one, isTurned && sameHours(hours, ofIt)); moreButton.setAttribute("aria-expanded", String(!more.hidden)); if (isNow) more.hidden = true;
    spreadOnes.forEach((one, spread) => { press(one, Boolean(around) && around.spread === spread); one.textContent = spreadWords(spread, isArriving); }); [...grid.children].forEach((one, hour) => press(one, !isOwn && hours.includes(hour)));
    const sentence = isOwn ? "Your own parts of the day count. You change them under “Hours that count”." : (isAny() ? "Every hour from 6:00 to 20:59 counts alike, the night does not. " + (DAY_WORDS[kindOfDay] || "") : whenInWords(hours, kindOfDay, isArriving)) + "."; if (words.textContent !== sentence) words.textContent = sentence;
    if (isTurned) { const middle = around ? around.middle : all.length ? (all[0].from + Math.floor((all[0].length - 1) / 2)) % HOURS : 12; dial.draw(shownHour(middle, isArriving), hours.map((hour) => shownHour(hour, isArriving)), around ? around.spread : null, isArriving); dial.input.setAttribute("aria-label", isArriving ? "Arrive by" : "Leave at"); dial.input.setAttribute("aria-valuetext", clock(shownHour(middle, isArriving)) + ". " + sentence); }
    settle();
  }
  return { draw, open: (keepsFocus) => toggle(true, keepsFocus), close: (keepsFocus) => toggle(false, keepsFocus), isOpen: () => isOpen, notes, own };
}
