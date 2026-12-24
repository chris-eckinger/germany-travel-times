// Trial "newdesign": the trip picker of the new page, as in the agreed model. Tabs Leave at and Arrive by, "Now", the kind of day, one row of hours to turn, one slider for the time
// range, parts of the day as signs, single hours. It takes and gives the same as tripPicker of when.js and changes nothing by itself.
import { START_HOURS, WHEN_DAYPARTS, hoursOf, sameHours, stretchesOf, whenInWords } from "./when.js";
const HOURS = 24, WHOLE = 12, clock = (hour) => (hour % HOURS) + ":00", lastMinute = ({ from, length }) => (from + length - 1) % HOURS + ":59";
const DAY_WORDS = { weekday: "Monday to Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday" };
export const PRESETS = [{ name: "Except night", hours: START_HOURS, inLine: "daytime and evening", brief: "" }, ...[["Morning", "in the morning", "morning"], ["Noon & afternoon", "noon and afternoon", "afternoon"], ["Evening", "in the evening", "evening"], ["Night", "at night", "night"]].map(([name, inLine, brief], at) => ({ name, inLine, brief, hours: WHEN_DAYPARTS[at + 1].hours }))];
const SPREADS = Array.from({ length: WHOLE + 1 }, (_, at) => at);
const PART_ICONS = ["<svg width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M19.500 14.800A8 8 0 0 1 9.200 4.500a8 8 0 1 0 10.300 10.300z\"/><path d=\"M3.500 3.500l17 17\"/></svg>", "<svg width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M7 17a5 5 0 0 1 10 0M2.500 17H4.500M19.500 17h2M5 10.500l1.300 1.300M19 10.500l-1.300 1.300M3.500 21h17\"/><path d=\"M12 9V3M9.300 5.500L12 2.800l2.700 2.700\"/></svg>", "<svg width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"4.300\"/><path d=\"M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400\"/></svg>", "<svg width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M7 17a5 5 0 0 1 10 0M2.500 17H4.500M19.500 17h2M5 10.500l1.300 1.300M19 10.500l-1.300 1.300M3.500 21h17\"/><path d=\"M12 2.800v6M9.300 6.200L12 8.900l2.700-2.700\"/></svg>", "<svg width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M19.500 14.800A8 8 0 0 1 9.200 4.500a8 8 0 1 0 10.300 10.300z\"/></svg>", "<svg width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"1.500\" y=\"6\" width=\"9.500\" height=\"12\" rx=\"2\" fill=\"currentColor\"/><rect x=\"13\" y=\"6\" width=\"9.500\" height=\"12\" rx=\"2\"/><path d=\"M4.500 9.500h3.500l-2 5\" stroke=\"#fff\" stroke-width=\"1.600\"/><path d=\"M19.800 11.200a1.700 1.700 0 1 0-1.700 1.300c1.400 0 1.700-.9 1.700-1.700 0 2-.6 3.400-2 4\" stroke-width=\"1.600\"/></svg>"];
const withIcon = (one, at) => { const text = one.textContent; one.textContent = ""; one.innerHTML = PART_ICONS[at]; one.append(make("span", "", text)); one.title = text; one.setAttribute("aria-label", text); return one; };
const make = (tag, className, text) => { const one = document.createElement(tag); if (className) one.className = className; if (text) one.textContent = text; return one; };
const button = (text, className) => { const one = make("button", className, text); one.type = "button"; return one; };
const press = (one, isOn) => { one.classList.toggle("on", isOn); one.setAttribute("aria-pressed", String(isOn)); };
function aroundOf(hours, isArriving) { const all = stretchesOf(hours), { from, length } = all[0] || {}; if (isArriving) return all.length === 1 && length < HOURS ? { middle: (from + length - 1) % HOURS, spread: length - 1 } : null; return all.length === 1 && length % 2 && length < HOURS ? { middle: (from + (length - 1) / 2) % HOURS, spread: (length - 1) / 2 } : null; }
const hoursAround = (middle, spread, isArriving) => (spread >= WHOLE ? hoursOf(0, HOURS) : isArriving ? hoursOf((middle - spread + 2 * HOURS) % HOURS, spread + 1) : hoursOf((middle - spread + 2 * HOURS) % HOURS, 2 * spread + 1));

const shownHour = (middle, isArriving) => (middle + (isArriving ? 1 : 0)) % HOURS, hourMeant = (shown, isArriving) => (shown - (isArriving ? 1 : 0) + HOURS) % HOURS;
const spreadWords = (spread, isArriving) => (spread >= WHOLE ? "24 hours" : isArriving ? "up to " + (spread + 1) + " h early" : spread ? "± " + spread + " h" : "1 hour");      // the hour 16 is "by 17:00, up to 1 h early": two readers wondered at "1 h earlier" for two hours
// The hours in the words of the line "When?": "leave 17:00 \u00b1 1 h".
export function hoursInLine(hours, isArriving) {
  const around = aroundOf(hours, isArriving), all = stretchesOf(hours); if (!all.length) return "no hour chosen"; if (all[0].length === HOURS) return "day and night";
  return (isArriving ? "arrive " : "leave ") + (around && isArriving && !around.spread ? "by " + clock(around.middle + 1) : around && !isArriving && around.spread <= 3 ? clock(around.middle) + (around.spread ? " " + spreadWords(around.spread) : "") : all.map((one) => clock(one.from) + "\u2013" + (isArriving ? clock(one.from + one.length) : lastMinute(one))).join(", "));
}

function hourDial({ turned, rested, picked, turning }) {
  const box = make("div"), band = make("i"), roll = make("div"), input = make("input"), cells = []; box.classList.add("whenDial"); band.classList.add("whenBand"); roll.classList.add("whenRoll"); input.classList.add("whenHour");
  Object.assign(input, { type: "range", min: "-1", max: "24", step: "1" }); input.dataset.set = "yes"; roll.setAttribute("aria-hidden", "true"); roll.tabIndex = -1;
  for (let at = 0; at < 3 * HOURS; at++) { const cell = make("span", "", String(at % HOURS)); cell.append(make("em", "", ":00")); cell.dataset.hour = String(at % HOURS); cells.push(cell); roll.append(cell); }
  box.append(band, roll, input);
  let isRow = false, size = 0, half = 0, last = 0, set = -1, timer = 0, isHeld = false, drag = null, wheeled = 0;
  const place = () => (isRow ? roll.scrollLeft : roll.scrollTop), goTo = (at) => { if (isRow) roll.scrollLeft = at; else roll.scrollTop = at; set = place(); }, middleCell = () => Math.round(place() / size) + half;
  const measure = () => { isRow = getComputedStyle(roll).flexDirection === "row"; const one = cells[0].getBoundingClientRect(), all = roll.getBoundingClientRect(); size = isRow ? roll.scrollWidth / 72 : roll.scrollHeight / 72; half = isRow ? 4 : 3; return size > 0; };

  const follow = () => { const hour = middleCell() % HOURS; if (hour !== last) { last = hour; turned(hour); return true; } return false; };
  // Safari lets the row run on after the finger has gone and tells of it with gaps: only "scrollend" says that it rests.
  const REST = "onscrollend" in window ? 1000 : 160, stopSoon = (wait = REST) => { clearTimeout(timer); const stood = place(); timer = setTimeout(() => { if (isHeld || drag) { timer = 0; return; } if (Math.abs(place() - stood) >= 1 || follow()) { stopSoon(160); return; } timer = 0; if (measure()) goTo((HOURS + last - half) * size); turning(false); rested(); }, wait); };
  roll.addEventListener("scroll", () => { if (!size || Math.abs(place() - set) < 1) return; set = -1; turning(true); stopSoon(); if (follow()) stopSoon(); }, { passive: true }); roll.addEventListener("scrollend", () => { if (set < 0) stopSoon(60); }, { passive: true });
  roll.addEventListener("touchstart", () => { isHeld = true; }, { passive: true }); for (const end of ["touchend", "touchcancel"]) roll.addEventListener(end, () => { isHeld = false; if (set < 0) stopSoon(300); }, { passive: true });
  roll.onclick = (event) => { const cell = event.target.closest("[data-hour]"); if (cell && !(drag && drag.isMoved)) picked(Number(cell.dataset.hour)); };

  roll.onpointerdown = (event) => { if (event.pointerType !== "mouse" || event.button) return; event.preventDefault(); input.focus({ preventScroll: true }); drag = { from: isRow ? event.clientX : event.clientY, at: place(), isMoved: false }; };
  roll.onpointermove = (event) => { if (!drag) return; const by = (isRow ? event.clientX : event.clientY) - drag.from; if (!drag.isMoved) { if (Math.abs(by) < 5) return; drag.isMoved = true; roll.classList.add("isDragged"); try { roll.setPointerCapture(event.pointerId); } catch (error) { /* gone already */ } } if (isRow) roll.scrollLeft = drag.at - by; else roll.scrollTop = drag.at - by; };
  roll.onpointerup = roll.onpointercancel = () => { const wasMoved = drag && drag.isMoved; roll.classList.remove("isDragged"); if (wasMoved) { stopSoon(); setTimeout(() => { drag = null; stopSoon(); }); } else drag = null; };
  box.addEventListener("wheel", (event) => { if (!isRow || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return; event.preventDefault(); wheeled += event.deltaMode ? 100 * Math.sign(event.deltaY) : event.deltaY; if (Math.abs(wheeled) < 40) return; picked((last + Math.sign(wheeled) + HOURS) % HOURS); wheeled = 0; }, { passive: false });
  input.oninput = () => picked((Number(input.value) + HOURS) % HOURS);

  return { box, input, draw: (middle, hours, spread, isBackwards) => {
    if (!measure()) return; const isTurning = Boolean(timer || isHeld || drag);

    if (middle !== last || !isTurning && (set < 0 || middleCell() % HOURS !== middle)) { clearTimeout(timer); timer = 0; turning(false); goTo((HOURS + middle - half) * size); } last = middle; input.value = String(middle);
    band.hidden = spread === null; band.style.setProperty("--before", String((spread || 0) + (isBackwards ? 1 : 0))); band.style.setProperty("--after", String(isBackwards ? 0 : spread || 0)); roll.classList.toggle("isUneven", spread === null);
    cells.forEach((cell, at) => { const hour = at % HOURS; cell.className = (hours.includes(hour) || isBackwards && hours.includes((hour + 1) % HOURS) ? "in" : "") + (hour === middle && spread !== null ? " middle" : ""); });
  } };
}

export function tripPicker(box, acts) {
  const sheet = make("div"), tabs = make("div"), soon = make("div", "note"), days = make("div"), turn = make("div"), spreads = make("div"), presets = make("div"), more = make("div"), grid = make("div", "hourButtons"), notes = make("div"), foot = make("div"), words = make("div"), done = button("Done");
  sheet.classList.add("whenSheet"); tabs.classList.add("whenTabs"); soon.classList.add("whenSoon"); days.classList.add("whenDays"); turn.classList.add("whenTurn"); spreads.classList.add("whenSpreads"); presets.classList.add("whenPresets"); more.classList.add("whenMore"); notes.classList.add("whenNotes"); foot.classList.add("whenFoot"); words.classList.add("whenWords"); done.classList.add("whenDone");
  sheet.setAttribute("aria-label", "When do you travel?"); sheet.hidden = true;
  for (const [one, label] of [[tabs, "Leave or arrive"], [days, "Kind of day"], [spreads, "How many hours around it"], [presets, "Part of the day"], [grid, "Single hours"]]) { one.setAttribute("role", "group"); one.setAttribute("aria-label", label); }
  words.setAttribute("role", "status"); soon.setAttribute("role", "status"); soon.hidden = more.hidden = true;
  let view = null, isOpen = false, lastHours = null, kept = 13;
  const choose = (hours) => { soon.hidden = true; acts.choose(hours); }, aroundNow = () => aroundOf(view.hours, view.isArriving) || (view.hours.length === HOURS ? { middle: kept, spread: WHOLE } : null), spreadNow = () => { const around = aroundNow(); return around ? around.spread : 1; }, atHour = (shown) => { const spread = spreadNow(); kept = hourMeant(shown, view.isArriving); return hoursAround(kept, spread, view.isArriving); };
  const isAny = () => !view.isOwn && !view.isNow && !view.isArriving && sameHours(view.hours, START_HOURS), isTurning = () => !view.isOwn;
  const dial = hourDial({ turned: (hour) => acts.move(atHour(hour)), rested: () => acts.rest(), picked: (hour) => choose(atHour(hour)), turning: (isOn) => sheet.classList.toggle("isTurning", isOn) });
  const wanted = (isArriving) => (lastHours ? lastHours : hoursAround(acts.hourNow(), isArriving ? 0 : 1, isArriving));

  const asOther = (isArriving) => { const around = aroundOf(view.hours, view.isArriving); return around ? hoursAround(hourMeant(shownHour(around.middle, view.isArriving), isArriving), Math.min(3, Math.max(0, around.spread + (isArriving ? -1 : 1))), isArriving) : view.hours; };
  const tabOnes = [["leave", "Leave at", () => { if (view.isArriving) acts.arrive(false, asOther(false)); else if (!isTurning()) choose(wanted()); }],
    ["arrive", "Arrive by", () => { if (view.whyNoArriving) { soon.textContent = view.whyNoArriving; soon.hidden = !soon.hidden; } else if (!view.isArriving) acts.arrive(true, isTurning() ? asOther(true) : wanted(true)); }]].map(([key, label, act]) => { const one = button(label); one.dataset.value = key; one.onclick = act; tabs.append(one); return one; });
  const top = make("div", "whenTop"), nowOne = button("Now", "whenNow"), head = make("div", "whenRange"), headText = make("span", "", "Time range"), headValue = make("b"), range = make("input"), ends = make("div", "whenEnds");
  nowOne.title = "Sets the day and the hour to now"; nowOne.onclick = () => { soon.hidden = true; acts.now(); }; top.append(tabs, nowOne);
  Object.assign(range, { type: "range", min: "0", max: String(SPREADS.length - 1), step: "1" }); range.setAttribute("aria-label", "Time range around the hour"); head.append(headText, headValue); ends.append(make("span", "", "1 hour"), make("span", "", "24 hours")); spreads.append(head, range, ends);
  range.oninput = (event) => { event.stopPropagation(); const around = aroundNow(), all = stretchesOf(view.hours), spread = SPREADS[Number(range.value)]; if (around) kept = around.middle; else if (all.length) kept = (all[0].from + Math.floor(all[0].length / 2)) % HOURS; sheet.classList.add("isTurning"); soon.hidden = true; acts.move(hoursAround(kept, spread, view.isArriving)); };
  range.onchange = () => { sheet.classList.remove("isTurning"); acts.rest(); }; range.onpointerup = range.onpointercancel = () => sheet.classList.remove("isTurning");
  const presetOnes = PRESETS.map(({ name, hours }, at) => { const one = withIcon(button(name), at); one.onclick = () => { more.hidden = true; choose([...hours]); }; presets.append(one); return { one, hours }; }), moreButton = withIcon(button("Single hours"), 5); presets.append(moreButton); moreButton.classList.add("whenMoreButton"); 
  moreButton.onclick = () => { more.hidden = !more.hidden; draw(view); if (!more.hidden) sheet.scrollTop = 9999; };
  for (let hour = 0; hour < HOURS; hour++) { const one = button(String(hour).padStart(2, "0")); one.title = clock(hour) + " to " + clock(hour + 1); one.setAttribute("aria-label", one.title); one.onclick = () => choose(view.hours.includes(hour) ? view.hours.filter((other) => other !== hour) : [...view.hours, hour]); grid.append(one); }
  const own = button("Your parts of the day, with weights", "quiet"); own.classList.add("whenOwn"); own.onclick = () => acts.own(); more.append(make("div", "note", "Single hours, also with gaps:"), grid, own);
  turn.append(dial.box, spreads); foot.append(notes, done); sheet.append(top, soon, days, turn, presets, more, foot); box.append(sheet);

  sheet.dataset.place = "inside";
  function toggle(isWanted, keepsFocus) { if (isOpen === isWanted) return; isOpen = isWanted; sheet.hidden = !isOpen; soon.hidden = true; if (!isOpen) more.hidden = true; acts.toggled(); if (view) draw(view);  if (!keepsFocus && isOpen) (tabs.querySelector(".on") || tabs.firstChild).focus({ preventScroll: true }); }
  done.onclick = () => toggle(false); sheet.addEventListener("keydown", (event) => { if (event.key === "Escape") { event.stopPropagation(); toggle(false); } }); addEventListener("resize", () => { if (view) draw(view); });
  function draw(next) {
    view = next; const { hours, kindOfDay, isNow, isOwn, isArriving } = view, around = aroundNow(), all = stretchesOf(hours), isTurned = isTurning(); if (around) kept = around.middle; if (isTurned && hours.length) lastHours = [...hours];
    if (!isOpen) return;
    if (days.childElementCount !== view.days.length) { days.textContent = ""; for (const { key, label } of view.days) { const one = button(label); one.dataset.value = key; one.title = DAY_WORDS[key] || ""; one.onclick = () => { if (view.isArriving && key !== "weekday") acts.arrive(false, asOther(false)); acts.day(key); }; days.append(one); } }
    for (const one of days.children) press(one, one.dataset.value === kindOfDay);
    const tab = isOwn ? "" : isArriving ? "arrive" : "leave"; for (const one of tabOnes) press(one, one.dataset.value === tab); tabOnes[1].classList.toggle("isWaiting", Boolean(view.whyNoArriving)); if (view.whyNoArriving) tabOnes[1].setAttribute("aria-disabled", "true"); else tabOnes[1].removeAttribute("aria-disabled");
    turn.hidden = !isTurned; for (const { one, hours: ofIt } of presetOnes) { const isIt = isTurned && sameHours(hours, ofIt); press(one, isIt); one.classList.toggle("isNamed", isIt && more.hidden); } moreButton.classList.toggle("isNamed", !more.hidden || !around); moreButton.setAttribute("aria-expanded", String(!more.hidden));
    { const at = around ? SPREADS.reduce((best, spread, i) => (Math.abs(spread - around.spread) < Math.abs(SPREADS[best] - around.spread) ? i : best), 0) : 0; range.value = String(at); range.classList.toggle("isUneven", !around); headValue.textContent = !hours.length ? "none" : around ? spreadWords(around.spread, isArriving) + (around.spread < WHOLE ? " · " + clock(all[0].from) + "–" + (isArriving ? clock(all[0].from + all[0].length) : lastMinute(all[0])) : "") : hours.length + (hours.length === 1 ? " hour" : " single hours"); range.setAttribute("aria-valuetext", headValue.textContent); } [...grid.children].forEach((one, hour) => press(one, !isOwn && hours.includes(hour)));
    const sentence = isOwn ? "Your own parts of the day count. You change them under “Hours that count”." : whenInWords(hours, kindOfDay, isArriving) + "."; if (words.textContent !== sentence) words.textContent = sentence;
    if (isTurned) { const middle = around ? around.middle : all.length ? (all[0].from + Math.floor((all[0].length - 1) / 2)) % HOURS : 12; dial.draw(shownHour(middle, isArriving), hours.map((hour) => shownHour(hour, isArriving)), around ? around.spread : null, isArriving); dial.input.setAttribute("aria-label", isArriving ? "Arrive by" : "Leave at"); dial.input.setAttribute("aria-valuetext", clock(shownHour(middle, isArriving)) + ". " + sentence); }
   
  }
  return { draw, open: (keepsFocus) => toggle(true, keepsFocus), close: (keepsFocus) => toggle(false, keepsFocus), isOpen: () => isOpen, notes, words, own };
}
