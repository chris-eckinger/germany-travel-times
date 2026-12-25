// Trial "newdesign": the trip picker of the new page, as in the agreed model. Tabs Leave at and Arrive by, "Now", the kind of day, one row of hours to turn, one slider for the time
// range, parts of the day as signs, single hours. It takes and gives the same as tripPicker of when.js and changes nothing by itself.
import { START_HOURS, WHEN_DAYPARTS, aroundOf, hoursAround, hoursInLine, sameHours, stretchesOf, whenInWords } from "./when.js";
const HOURS = 24, WHOLE = 12, clock = (hour) => (hour % HOURS) + ":00", lastMinute = ({ from, length }) => (from + length - 1) % HOURS + ":59";
const DAY_WORDS = { weekday: "Monday to Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday" };
export const PRESETS = [{ name: "Except night", hours: START_HOURS, inLine: "daytime and evening", brief: "" }, ...[["Morning", "in the morning", "morning"], ["Noon & afternoon", "noon and afternoon", "afternoon"], ["Evening", "in the evening", "evening"], ["Night", "at night", "night"]].map(([name, inLine, brief], at) => ({ name, inLine, brief, hours: WHEN_DAYPARTS[at + 1].hours }))];
const SPREADS = Array.from({ length: WHOLE + 1 }, (_, at) => at);
const PART_ICONS = ["<svg width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M19.500 14.800A8 8 0 0 1 9.200 4.500a8 8 0 1 0 10.300 10.300z\"/><path d=\"M3.500 3.500l17 17\"/></svg>", "<svg width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M7 17a5 5 0 0 1 10 0M2.500 17H4.500M19.500 17h2M5 10.500l1.300 1.300M19 10.500l-1.300 1.300M3.500 21h17\"/><path d=\"M12 9V3M9.300 5.500L12 2.800l2.700 2.700\"/></svg>", "<svg width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"4.300\"/><path d=\"M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400\"/></svg>", "<svg width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M7 17a5 5 0 0 1 10 0M2.500 17H4.500M19.500 17h2M5 10.500l1.300 1.300M19 10.500l-1.300 1.300M3.500 21h17\"/><path d=\"M12 2.800v6M9.300 6.200L12 8.900l2.700-2.700\"/></svg>", "<svg width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M19.500 14.800A8 8 0 0 1 9.200 4.500a8 8 0 1 0 10.300 10.300z\"/></svg>", "<svg width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"1.500\" y=\"6\" width=\"9.500\" height=\"12\" rx=\"2\" fill=\"currentColor\"/><rect x=\"13\" y=\"6\" width=\"9.500\" height=\"12\" rx=\"2\"/><path d=\"M4.500 9.500h3.500l-2 5\" stroke=\"#fff\" stroke-width=\"1.600\"/><path d=\"M19.800 11.200a1.700 1.700 0 1 0-1.700 1.300c1.400 0 1.700-.9 1.700-1.700 0 2-.6 3.400-2 4\" stroke-width=\"1.600\"/></svg>"];
const withIcon = (one, at) => { const text = one.textContent; one.textContent = ""; one.innerHTML = PART_ICONS[at]; one.append(make("span", "", text)); one.title = text; one.setAttribute("aria-label", text); return one; };
const make = (tag, className, text) => { const one = document.createElement(tag); if (className) one.className = className; if (text) one.textContent = text; return one; };
const button = (text, className) => { const one = make("button", className, text); one.type = "button"; return one; };
const press = (one, isOn) => { one.classList.toggle("on", isOn); one.setAttribute("aria-pressed", String(isOn)); };
export { hoursInLine };
const spreadWords = (spread) => (spread >= WHOLE ? "24 hours" : spread ? "± " + spread + " h" : "1 hour");

// One row of hours to turn, nine in view. The hour in the middle is the chosen one; the band behind it covers the hours that count. turned(hour) while it turns, rested(), picked(hour) for a tap.
// The browser does the scrolling, with its own swing and its own stop at an hour. Nothing here writes the place of the row while it can still be moving: such writes ended the swing in Safari and left
// the row at a wrong hour. So the day stands there many times over instead of being put back to the middle at every rest.
function hourDial({ turned, rested, picked, turning }) {
  const DAYS = 21, SEEN = 9, HALF = 4, box = make("div"), band = make("i"), roll = make("div"), input = make("input"), cells = []; box.className = "whenDial"; band.className = "whenBand"; roll.className = "whenRoll"; input.className = "whenHour";
  Object.assign(input, { type: "range", min: "-1", max: "24", step: "1" }); input.dataset.set = "yes"; roll.setAttribute("aria-hidden", "true"); roll.tabIndex = -1;
  for (let at = 0; at < DAYS * HOURS; at++) { const cell = make("span", "", String(at % HOURS)); cell.dataset.hour = String(at % HOURS); cells.push(cell); roll.append(cell); }
  box.append(band, roll, input);
  let size = 0, last = 0, timer = 0, isMoving = false, isHeld = false, drag = null, wheeled = 0, written = -1, goal = -1, goalTimer = 0, between = 0, looks = "";
  const cellNow = () => Math.min(cells.length - 1, Math.max(0, Math.round(roll.scrollLeft / size) + HALF)), isBetween = () => Math.abs(roll.scrollLeft / size - Math.round(roll.scrollLeft / size)) > 0.05;
  // A cell is a whole number of pixels wide, so the row rests exactly at an hour in every browser. With broken widths it rested up to two pixels beside it, and after ten days of hours
  // the browser's own rounding came to a tenth of a cell.
  const measure = () => { const wide = Math.floor(box.clientWidth / SEEN); if (wide > 0 && wide !== size) { size = wide; box.style.setProperty("--cell", wide + "px"); written = -1; } return wide > 0; };
  // To an hour, by the shortest way from where the row stands, and never near its ends.
  function goTo(hour) {
    const from = cellNow(), day = Math.floor(from / HOURS), near = [day - 1, day, day + 1].map((one) => one * HOURS + hour).sort((one, other) => Math.abs(one - from) - Math.abs(other - from))[0];
    const cell = near > 2 * HOURS && near < (DAYS - 2) * HOURS ? near : (DAYS >> 1) * HOURS + hour;
    clearTimeout(timer); isMoving = false; if (Math.abs(roll.scrollLeft - (cell - HALF) * size) >= 1) roll.scrollLeft = (cell - HALF) * size; written = roll.scrollLeft; turning(false);
    goal = written; holdGoal();
  }
  // An hour chosen in the middle of a swing, even one that has not been heard of yet: what is left of the swing still pushes the row for a moment, so it is held there until nothing pushes any more or a finger takes hold of it.
  function holdGoal() {
    if (Math.abs(roll.scrollLeft - goal) >= 1) roll.scrollLeft = goal;
    clearTimeout(goalTimer); goalTimer = setTimeout(() => { if (Math.abs(roll.scrollLeft - goal) >= 1) holdGoal(); else goal = -1; }, 250);
  }
  const letGo = () => { clearTimeout(goalTimer); goal = -1; };
  const follow = () => { const hour = cellNow() % HOURS; if (hour === last) return; last = hour; turned(hour); };
  const REST = "onscrollend" in window ? 1000 : 160;       // where the browser does not say when a swing has ended
  function restSoon(wait) {
    clearTimeout(timer); const stood = roll.scrollLeft;
    timer = setTimeout(() => { if (isHeld || drag) return; if (Math.abs(roll.scrollLeft - stood) >= 1) { between = 0; restSoon(160); return; }
      // Between two hours nothing rests: on a page that stood still for a second Safari has more of the swing to come. Asked again four times: each question waits for the page, so a page that stands still gets more time by itself. A finger that lets go without a swing can leave the row there for good.
      if (isBetween() && between++ < 4) { restSoon(160); return; }
      between = 0; follow(); isMoving = false; turning(false); rested(); }, wait);
  }
  roll.addEventListener("scroll", () => {
    if (goal >= 0) { holdGoal(); return; }
    if (!size || !isMoving && Math.abs(roll.scrollLeft - written) < 1) return;
    written = -1; if (!isMoving) { isMoving = true; turning(true); } restSoon(REST); follow();
  }, { passive: true });
  roll.addEventListener("scrollend", () => { if (isMoving) restSoon(60); }, { passive: true });
  roll.addEventListener("touchstart", () => { isHeld = true; letGo(); }, { passive: true }); for (const end of ["touchend", "touchcancel"]) roll.addEventListener(end, () => { isHeld = false; if (isMoving) restSoon(300); }, { passive: true });
  roll.onclick = (event) => { const cell = event.target.closest("[data-hour]"); if (cell && !(drag && drag.isMoved)) picked(Number(cell.dataset.hour)); };
  // A mouse cannot push what scrolls, so it is done here; its wheel goes hour by hour.
  roll.onpointerdown = (event) => { if (event.pointerType !== "mouse" || event.button) return; event.preventDefault(); letGo(); input.focus({ preventScroll: true }); drag = { from: event.clientX, at: roll.scrollLeft, isMoved: false }; };
  roll.onpointermove = (event) => { if (!drag) return; const by = event.clientX - drag.from; if (!drag.isMoved) { if (Math.abs(by) < 5) return; drag.isMoved = true; roll.classList.add("isDragged"); try { roll.setPointerCapture(event.pointerId); } catch (error) { /* gone already */ } } roll.scrollLeft = drag.at - by; };
  roll.onpointerup = roll.onpointercancel = () => { if (!drag || !drag.isMoved) { drag = null; return; } const hour = cellNow() % HOURS; goTo(hour); roll.classList.remove("isDragged"); setTimeout(() => { drag = null; if (hour !== last) { last = hour; turned(hour); } rested(); }); };
  box.addEventListener("wheel", (event) => { if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return; event.preventDefault(); wheeled += event.deltaMode ? 100 * Math.sign(event.deltaY) : event.deltaY; if (Math.abs(wheeled) < 40) return; picked((last + Math.sign(wheeled) + HOURS) % HOURS); wheeled = 0; }, { passive: false });
  input.oninput = () => picked((Number(input.value) + HOURS) % HOURS);
  // hours: those of the cells that count; spread: null if they do not lie evenly around the middle one. isChosen: by a tap, a key or a button, so the row goes there even out of a swing.
  return { box, input, draw: (middle, hours, spread, isChosen) => {
    if ((isChosen || !isMoving || !size) && !measure()) return;      // asking for the width at every hour of a swing would make the browser lay out the page each time
    if (isChosen || !isMoving && !drag) { if (isMoving || cellNow() % HOURS !== middle || isBetween()) goTo(middle); last = middle; }
    input.value = String(middle); band.hidden = spread === null; band.style.setProperty("--around", String(Math.min(HALF, spread || 0))); roll.classList.toggle("isUneven", spread === null);
    const look = middle + "|" + spread + "|" + hours.join(); if (look === looks) return; looks = look; const has = new Set(hours);
    const names = Array.from({ length: HOURS }, (_, hour) => (has.has(hour) ? "in" : "") + (hour === middle && spread !== null ? " middle" : "")); cells.forEach((cell, at) => { if (cell.className !== names[at % HOURS]) cell.className = names[at % HOURS]; });
  } };
}

export function tripPicker(box, acts) {
  const sheet = make("div"), tabs = make("div"), soon = make("div", "note"), days = make("div"), turn = make("div"), spreads = make("div"), presets = make("div"), more = make("div"), grid = make("div", "hourButtons"), notes = make("div"), foot = make("div"), words = make("div"), done = button("Done");
  sheet.classList.add("whenSheet"); tabs.classList.add("whenTabs"); soon.classList.add("whenSoon"); days.classList.add("whenDays"); turn.classList.add("whenTurn"); spreads.classList.add("whenSpreads"); presets.classList.add("whenPresets"); more.classList.add("whenMore"); notes.classList.add("whenNotes"); foot.classList.add("whenFoot"); words.classList.add("whenWords"); done.classList.add("whenDone");
  sheet.setAttribute("aria-label", "When do you travel?"); sheet.hidden = true;
  for (const [one, label] of [[tabs, "Leave or arrive"], [days, "Kind of day"], [spreads, "How many hours around it"], [presets, "Part of the day"], [grid, "Single hours"]]) { one.setAttribute("role", "group"); one.setAttribute("aria-label", label); }
  words.setAttribute("role", "status"); soon.setAttribute("role", "status"); soon.hidden = more.hidden = true;
  let view = null, isOpen = false, lastHours = null, kept = 13, isChosen = false, isPushed = false;       // kept: the hour in the middle while all 24 count; isChosen: by a tap, a key or a button, so the row goes there
  const chosen = (act) => { soon.hidden = true; isChosen = true; act(); isChosen = false; }, choose = (hours) => chosen(() => acts.choose(hours)), goThere = () => { isChosen = true; draw(view); isChosen = false; };
  const aroundNow = () => aroundOf(view.hours) || (view.hours.length === HOURS ? { middle: kept, spread: WHOLE } : null), spreadNow = () => { const around = aroundNow(); return around ? around.spread : 1; }, atHour = (hour) => { const spread = spreadNow(); kept = hour; return hoursAround(hour, spread); };
  const isTurning = () => !view.isOwn;
  const dial = hourDial({ turned: (hour) => acts.move(atHour(hour)), rested: () => acts.rest(), picked: (hour) => choose(atHour(hour)), turning: (isOn) => sheet.classList.toggle("isTurning", isOn || isPushed) });
  const wanted = () => lastHours || [...START_HOURS];
  const tabOnes = [["leave", "Leave at", () => { if (view.isArriving) chosen(() => acts.arrive(false, view.hours)); else if (!isTurning()) choose(wanted()); }],
    ["arrive", "Arrive by", () => { if (view.whyNoArriving) { soon.textContent = view.whyNoArriving; soon.hidden = !soon.hidden; } else if (!view.isArriving) chosen(() => acts.arrive(true, isTurning() ? view.hours : wanted())); }]].map(([key, label, act]) => { const one = button(label); one.dataset.value = key; one.onclick = act; tabs.append(one); return one; });
  const top = make("div", "whenTop"), nowOne = button("Now", "whenNow"), head = make("div", "whenRange"), headText = make("span", "", "Time range"), headValue = make("b"), range = make("input"), ends = make("div", "whenEnds");
  nowOne.title = "Sets the day and the hour to now"; nowOne.onclick = () => chosen(() => acts.now()); top.append(tabs, nowOne);
  Object.assign(range, { type: "range", min: "0", max: String(SPREADS.length - 1), step: "1" }); range.setAttribute("aria-label", "Time range around the hour"); head.append(headText, headValue); ends.append(make("span", "", "1 hour"), make("span", "", "24 hours")); spreads.append(head, range, ends);
  // While the slider is pushed the map follows as with the row.
  range.oninput = (event) => { event.stopPropagation(); const around = aroundNow(), all = stretchesOf(view.hours); if (around) kept = around.middle; else if (all.length) kept = (all[0].from + Math.floor((all[0].length - 1) / 2)) % HOURS; isPushed = true; sheet.classList.add("isTurning"); soon.hidden = true; acts.move(hoursAround(kept, SPREADS[Number(range.value)])); };
  range.onchange = () => { isPushed = false; sheet.classList.remove("isTurning"); acts.rest(); }; for (const end of ["pointerup", "pointercancel", "blur"]) range.addEventListener(end, () => { if (isPushed) setTimeout(() => { if (isPushed) range.onchange(); }, 50); });
  const presetOnes = PRESETS.map(({ name, hours }, at) => { const one = withIcon(button(name), at); one.onclick = () => { more.hidden = true; choose([...hours]); }; presets.append(one); return { one, hours }; }), moreButton = withIcon(button("Single hours"), 5); presets.append(moreButton); moreButton.classList.add("whenMoreButton"); 
  moreButton.onclick = () => { more.hidden = !more.hidden; draw(view); if (!more.hidden) sheet.scrollTop = 9999; };
  for (let hour = 0; hour < HOURS; hour++) { const one = button(String(hour).padStart(2, "0")); one.title = clock(hour) + " to " + lastMinute({ from: hour, length: 1 }); one.setAttribute("aria-label", one.title); one.onclick = () => choose(view.hours.includes(hour) ? view.hours.filter((other) => other !== hour) : [...view.hours, hour]); grid.append(one); }
  const own = button("Your parts of the day, with weights", "quiet"); own.classList.add("whenOwn"); own.onclick = () => acts.own(); more.append(make("div", "note", "Single hours, also with gaps:"), grid, own);
  turn.append(dial.box, spreads); foot.append(notes, done); sheet.append(top, soon, days, turn, presets, more, foot); box.append(sheet);

  sheet.dataset.place = "inside";
  function toggle(isWanted, keepsFocus) { if (isOpen === isWanted) return; isOpen = isWanted; sheet.hidden = !isOpen; soon.hidden = true; if (!isOpen) more.hidden = true; acts.toggled(); if (view) goThere(); if (!keepsFocus && isOpen) (tabs.querySelector(".on") || tabs.firstChild).focus({ preventScroll: true }); }
  done.onclick = () => toggle(false); sheet.addEventListener("keydown", (event) => { if (event.key === "Escape") { event.stopPropagation(); toggle(false); } }); new ResizeObserver(() => { if (view && isOpen) goThere(); }).observe(dial.box);
  function draw(next) {
    view = next; const { hours, kindOfDay, isNow, isOwn, isArriving } = view, around = aroundNow(), all = stretchesOf(hours), isTurned = isTurning(); if (around) kept = around.middle; if (isTurned && hours.length) lastHours = [...hours];
    if (!isOpen) return;
    if (days.childElementCount !== view.days.length) { days.textContent = ""; for (const { key, label } of view.days) { const one = button(label); one.dataset.value = key; one.title = DAY_WORDS[key] || ""; one.onclick = () => chosen(() => acts.day(key)); days.append(one); } }
    for (const one of days.children) press(one, one.dataset.value === kindOfDay);
    const tab = isArriving && !isOwn ? "arrive" : "leave";      // the parts of one's own always count for leaving
    for (const one of tabOnes) press(one, one.dataset.value === tab); tabOnes[1].classList.toggle("isWaiting", Boolean(view.whyNoArriving)); if (view.whyNoArriving) tabOnes[1].setAttribute("aria-disabled", "true"); else tabOnes[1].removeAttribute("aria-disabled");
    turn.hidden = !isTurned; for (const { one, hours: ofIt } of presetOnes) { const isIt = isTurned && sameHours(hours, ofIt); press(one, isIt); one.classList.toggle("isNamed", isIt && more.hidden); } moreButton.classList.toggle("isNamed", !more.hidden || !around); moreButton.setAttribute("aria-expanded", String(!more.hidden));
    { const at = around ? SPREADS.reduce((best, spread, i) => (Math.abs(spread - around.spread) < Math.abs(SPREADS[best] - around.spread) ? i : best), 0) : 0; if (!isPushed) range.value = String(at); range.classList.toggle("isUneven", !around); headValue.textContent = !hours.length ? "none" : around ? spreadWords(around.spread) + (around.spread < WHOLE ? " · " + clock(all[0].from) + "–" + lastMinute(all[0]) : "") : hours.length + (hours.length === 1 ? " hour" : " single hours"); range.setAttribute("aria-valuetext", headValue.textContent); } [...grid.children].forEach((one, hour) => press(one, !isOwn && hours.includes(hour)));
    const sentence = isOwn ? "Your own parts of the day count. You change them under “Hours that count”." : whenInWords(hours, kindOfDay, isArriving) + "."; if (words.textContent !== sentence) words.textContent = sentence;
    if (isTurned) { const middle = around ? around.middle : all.length ? (all[0].from + Math.floor((all[0].length - 1) / 2)) % HOURS : 12; dial.draw(middle, hours, around ? around.spread : null, isChosen); dial.input.setAttribute("aria-label", isArriving ? "Arrive at" : "Leave at"); dial.input.setAttribute("aria-valuetext", clock(middle) + ". " + sentence); }
   
  }
  return { draw, open: (keepsFocus) => toggle(true, keepsFocus), close: (keepsFocus) => toggle(false, keepsFocus), isOpen: () => isOpen, notes, words, own };
}
