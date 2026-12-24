// Trial "when": day, part of the day, hours and "Now" in one element. The hours are those of setting off; a stretch is { from, length }, it may run over midnight. While the
// element is on, its own parts of the day stand in for the visitor's, which stay as they are (main.js: settleWhen). This file draws it and does its sums; it changes nothing.
const HOURS = 24, clock = (hour) => (hour % HOURS) + ":00";
export const hoursOf = (from, length) => Array.from({ length }, (_, at) => (from + at) % HOURS);
// Each hour is in exactly one part. The night has weight 0: without a part chosen the average is that of the other three, every hour alike.
export const WHEN_DAYPARTS = [{ name: "Morning", hours: hoursOf(6, 5), weight: 5 }, { name: "Daytime", hours: hoursOf(11, 7), weight: 7 }, { name: "Evening", hours: hoursOf(18, 5), weight: 5 }, { name: "Night", hours: hoursOf(23, 7), weight: 0 }];
export const START_HOURS = hoursOf(6, 17);               // "Except night"
const FIRST_WIDTH = 5;                                   // of a stretch that is moved from "Except night" or from all hours: ± 2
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
export const nameOfHours = (hours) => { const all = stretchesOf(hours); return !all.length ? "no hour" : all[0].length === HOURS ? "day and night" : "leaving " + all.map(({ from, length }) => clock(from) + "\u2013" + clock(from + length)).join(", "); };
const DAY_WORDS = { weekday: "Monday to Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday" };
export function whenInWords(hours, kindOfDay) {
  const all = stretchesOf(hours), day = ", " + (DAY_WORDS[kindOfDay] || kindOfDay); if (!all.length) return "No hour is chosen, so the map has no times.";
  return "Setting off " + (all[0].length === HOURS ? "at any hour, day and night" : "between " + all.map(({ from, length }) => clock(from) + " and " + clock(from + length)).join(", or between ")) + day;
}
// The stretch that the handle moves: the only one, or for hours with gaps the shortest that holds them all.
function stretchOf(hours) {
  const all = stretchesOf(hours); if (all.length < 2) return all[0] || { from: 12, length: 1 };
  const gaps = all.map(({ from, length }, at) => { const next = all[(at + 1) % all.length].from; return { next, size: (next - from - length + HOURS) % HOURS }; }), widest = gaps.reduce((one, other) => (other.size > one.size ? other : one));
  return { from: widest.next, length: HOURS - widest.size };
}
const widthText = (length) => (length === HOURS ? "all" : length === 1 ? "1 hour" : "± " + (length % 2 ? "" : length > 2 ? Math.floor((length - 1) / 2) : "") + (length % 2 ? (length - 1) / 2 : "½") + " h");
const wider = (length) => Math.min(HOURS, length + 2), narrower = (length) => Math.max(1, length === HOURS ? HOURS - 1 : length - 2);
const around = (middle, length) => hoursOf(((Math.round(middle - (length - 1) / 2)) % HOURS + HOURS) % HOURS, length);

const make = (tag, className, text) => { const one = document.createElement(tag); if (className) one.className = className; if (text) one.textContent = text; return one; };
const button = (text, className) => { const one = make("button", className, text); one.type = "button"; return one; };
// box: an empty element that stays. acts: { move(hours) while a finger drags, choose(hours), rest() after a drag, day(key), now(), own() }. Returns draw(view) with
// view: { days: [{ key, label }], kindOfDay, hours, isNow, isOwn, hasOwn }.
export function whenElement(box, acts) {
  const days = make("div", "segments"), quick = make("div", "segments"), row = make("div"), track = make("div"), input = make("input"), less = button("−"), width = make("span"), more = button("+"), axis = make("div"), words = make("div"), single = make("details"), grid = make("div");
  days.id = "whenDays"; quick.id = "whenQuick"; row.id = "whenRow"; track.id = "whenTrack"; width.id = "whenWidth"; axis.id = "whenAxis"; words.id = "whenWords"; single.id = "whenSingle"; grid.className = "hourButtons"; input.id = "whenHour"; less.id = "whenLess"; more.id = "whenMore";
  for (const [one, label] of [[days, "Kind of day"], [quick, "Part of the day"], [grid, "Single hours of setting off"]]) { one.setAttribute("role", "group"); one.setAttribute("aria-label", label); }
  Object.assign(input, { type: "range", min: "-1", max: "24", step: "1" }); input.dataset.set = "yes"; input.setAttribute("aria-label", "Hour of setting off, the middle"); less.setAttribute("aria-label", "Fewer hours around it"); more.setAttribute("aria-label", "More hours around it");
  const fields = Array.from({ length: HOURS }, () => track.appendChild(make("i"))); track.append(input); for (const hour of [0, 6, 12, 18, 24]) { const one = make("span", "", String(hour)); one.style.left = 100 * hour / HOURS + "%"; axis.append(one); }
  const single_ = make("summary", "", "Choose single hours"), ownNote = button("Your parts of the day, with weights", "quiet"); single.append(single_, grid, ownNote); ownNote.id = "whenOwn"; ownNote.onclick = () => acts.own();
  row.append(words, less, width, more); box.append(days, quick, track, axis, row, single); words.setAttribute("role", "status");
  let view = null, held = null, isTouched = false;
  const stretch = () => stretchOf(view.hours), isWhole = ({ length }) => length === HOURS || sameHours(view.hours, START_HOURS), lengthMoved = () => { const now = stretch(); return isWhole(now) ? FIRST_WIDTH : now.length; }, middleOf = ({ from, length }) => (from + (length - 1) / 2) % HOURS;
  const hourAt = (x) => { const box = track.getBoundingClientRect(); return (x - box.left) / box.width * HOURS; };
  // A finger on the stretch takes it along; beside it, or on the whole day, the middle comes to the finger.
  track.onpointerdown = (event) => {
    if (event.button) return; const at = hourAt(event.clientX), now = stretch(), isInside = !isWhole(now) && view.hours.includes(Math.min(23, Math.max(0, Math.floor(at))));
    held = { pointer: event.pointerId, length: lengthMoved(), offset: isInside ? ((middleOf(now) + 0.5 - at + 36) % HOURS) - 12 : 0, start: event.clientX, isInside, last: "" }; try { track.setPointerCapture(event.pointerId); } catch (error) { /* a pointer that is gone already */ }
    if (event.pointerType === "mouse") { event.preventDefault(); input.focus({ preventScroll: true }); } if (!isInside && event.pointerType === "mouse") moveTo(event.clientX);
  };
  const moveTo = (x) => { const hours = around(hourAt(x) + held.offset - 0.5, held.length), key = hours.join(); if (key === held.last) return; held.last = key; held.isMoved = true; acts.move(hours); };
  track.onpointermove = (event) => { if (held && event.pointerId === held.pointer && (held.isMoved || Math.abs(event.clientX - held.start) > 4)) moveTo(event.clientX); };
  track.onpointerup = (event) => { if (!held || event.pointerId !== held.pointer) return; if (!held.isMoved && !held.isInside) moveTo(event.clientX); const { isMoved } = held; held = null; if (isMoved) acts.rest(); };
  track.onpointercancel = () => { const wasMoved = held && held.isMoved; held = null; if (wasMoved) acts.rest(); };
  // The keyboard and screen readers move the middle; past midnight it goes on at the other end.
  input.oninput = () => { acts.choose(around(Number(input.value) + (stretch().length % 2 || isWhole(stretch()) ? 0 : 0.5), lengthMoved())); };
  less.onclick = () => { const now = stretch(); acts.choose(around(middleOf(now), narrower(now.length))); }; more.onclick = () => { const now = stretch(); acts.choose(around(middleOf(now), wider(now.length))); };
  for (let hour = 0; hour < HOURS; hour++) { const one = button(String(hour).padStart(2, "0")); one.title = clock(hour) + " to " + clock(hour + 1); one.setAttribute("aria-label", one.title); one.onclick = () => acts.choose(view.hours.includes(hour) ? view.hours.filter((other) => other !== hour) : [...view.hours, hour]); grid.append(one); }
  const press = (one, isOn) => { one.classList.toggle("on", isOn); one.setAttribute("aria-pressed", String(isOn)); };
  const quickOnes = [["Now", null], ["Except night", START_HOURS], ...WHEN_DAYPARTS.map(({ name, hours }) => [name, hours])].map(([name, hours]) => { const one = button(name); one.onclick = () => (hours ? acts.choose([...hours]) : acts.now()); quick.append(one); return { one, hours }; });
  const own = button("Your own"); own.onclick = () => acts.own(); quick.append(own);
  return (next) => {
    view = next; const { hours, kindOfDay, isNow, isOwn } = view, now = stretch();
    if (days.childElementCount !== view.days.length) { days.textContent = ""; for (const { key, label } of view.days) { const one = button(label); one.dataset.value = key; one.onclick = () => acts.day(key); days.append(one); } }
    for (const one of days.children) press(one, one.dataset.value === kindOfDay);
    for (const { one, hours: ofIt } of quickOnes) press(one, !isOwn && (ofIt ? !isNow && sameHours(hours, ofIt) : isNow)); own.hidden = !view.hasOwn; press(own, isOwn);
    track.hidden = row.hidden = axis.hidden = single.hidden = isOwn; if (isOwn) return;
    fields.forEach((one, hour) => { const isIn = hours.includes(hour); one.className = !isIn ? "" : "in" + (hours.includes((hour + 23) % 24) && hour ? "" : " first") + (hours.includes((hour + 1) % 24) && hour < 23 ? "" : " last"); });
    input.value = String(Math.floor(middleOf(now))); const text = whenInWords(hours, kindOfDay); input.setAttribute("aria-valuetext", text); if (words.textContent !== text) words.textContent = text;
    width.textContent = widthText(now.length); less.disabled = now.length === 1; more.disabled = now.length === HOURS; [...grid.children].forEach((one, hour) => press(one, hours.includes(hour)));
  };
}
