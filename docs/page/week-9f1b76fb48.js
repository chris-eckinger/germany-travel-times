// The four kinds of day of the chosen spot in one small grid, a row for each and a field for each hour, in the colours of the map.
// From ideas/medical-imaging.md, 5zf. Draws only; main.js brings the minutes.
import { colourOf, minutesOfTile, minutesText } from "./combine-9f1b76fb48.js?v=9f1b76fb48";
import { settings } from "./settings-9f1b76fb48.js?v=9f1b76fb48";

const HOURS = 24, SHORT = { weekday: "Mon–Thu", friday: "Fri", saturday: "Sat", sunday: "Sun" }, LONG = { weekday: "Monday to Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday" };
let box = null, shown = null, picked = null;           // picked: { kind, hour } of the field that was pressed
const connected = (minutes) => (minutes >= settings.noConnectionMinutes ? NaN : minutes);
// A long list brings its average with it, as the map has it: a place without a trip in one of the hours does not take the average away there.
const average = (row, shares) => (row.average !== undefined ? row.average : connected(minutesOfTile(row.minutes, 0, shares)));
// The hour in which one sets out. The mean over several places comes in ready.
// The fields go by the clock where one leaves: shift hours ahead of the page's, or null where the places have different clocks; then it is the page's own.
const minutesAt = ({ minutes }, hour) => minutes[(hour - (shown.shift || 0) + HOURS) % HOURS];
const hourText = (row, hour) => (row.kind === "weekday" ? SHORT : LONG)[row.kind] + ", leaving " + hour + ":00 to " + (hour + 1) + ":00" + (shown.shift === null ? " (Central European Time)" : "") + ": " + minutesText(connected(minutesAt(row, hour)));

// One sentence: which day stands out, against Monday to Thursday. Two averages count as equal by the rule of the trial "changes".
export function weekSentence(rows, shares) {
  const usual = rows.find((row) => row.kind === "weekday"); if (!usual || rows.some((row) => !row.minutes)) return "";
  const base = average(usual, shares), others = rows.filter((row) => row !== usual).map((row) => ({ kind: row.kind, minutes: average(row, shares) }));
  const without = others.filter((row) => row.minutes !== row.minutes).map((row) => LONG[row.kind]);
  if (base !== base) return ""; if (without.length) return "Some hours without a trip: " + without.join(", ") + ".";
  const most = others.reduce((one, other) => (Math.abs(other.minutes - base) > Math.abs(one.minutes - base) ? other : one)), difference = Math.round(most.minutes) - Math.round(base);
  if (Math.abs(difference) <= (base < settings.shortAverage ? settings.equalMinutesWhenShort : settings.equalMinutes)) return "About the same on all days.";
  return LONG[most.kind] + ": " + minutesText(Math.abs(difference)) + (difference > 0 ? " longer" : " less") + " than Mon–Thu.";
}
function build(card, before) {
  box = document.createElement("div"); box.id = "weekBox"; card.insertBefore(box, before);
  box.innerHTML = "<div class=\"weekHours\" aria-hidden=\"true\"><span></span><i>" + [0, 6, 12, 18, 24].map((hour) => "<b style=\"left:" + (100 * hour / HOURS) + "%\">" + hour + "</b>").join("") + "</i><span></span></div><div class=\"weekRows\"></div><div class=\"weekLine note\"></div><button type=\"button\" class=\"quiet weekLoad\">Load the other days</button>";
  box.addEventListener("click", (event) => { const field = event.target.closest("[data-hour]"); if (!field || !shown) return; const hour = Number(field.dataset.hour), kind = field.dataset.kind; picked = picked && picked.kind === kind && picked.hour === hour ? null : { kind, hour }; draw(); });
}
function draw() {
  const { rows, shares, now, asks } = shown;
  box.querySelector(".weekRows").innerHTML = rows.map((row) => {
    const { kind, minutes, state } = row, time = !minutes ? (state === "failed" ? "not loaded" : asks ? "" : "…") : minutesText(average(row, shares));
    const fields = Array.from({ length: HOURS }, (nothing, hour) => "<i data-kind=\"" + kind + "\" data-hour=\"" + hour + "\"" + (minutes ? " title=\"" + hourText(row, hour) + "\"" : "") + (picked && picked.kind === kind && picked.hour === hour ? " class=\"picked\"" : "") + " style=\"" + (minutes ? "background:" + colourOf(connected(minutesAt(row, hour))) : "") + "\"></i>").join("");
    return "<div class=\"weekRow" + (kind === now ? " isNow" : "") + (minutes ? "" : " isComing") + "\"><span>" + SHORT[kind] + "</span><div aria-hidden=\"true\">" + fields + "</div><span class=\"weekTime\"><span class=\"onlyHeard\">" + LONG[kind] + ": </span>" + time + "</span></div>";
  }).join("");
  const row = picked && rows.find((one) => one.kind === picked.kind), line = row && row.minutes ? hourText(row, picked.hour) : weekSentence(rows, shares);
  box.querySelector(".weekLine").textContent = line || (asks ? "" : rows.some((one) => !one.minutes && one.state !== "failed") ? shown.coming : "\u00a0");
  box.querySelector(".weekLoad").hidden = !asks;
}
// what: { rows: [{ kind, minutes (24 numbers) or null, state }], shares, now, spot, shift (0 when left out), asks, onAsk }, or null to hide it.
export function renderWeek(card, before, what) {
  if (!what) { if (box) box.hidden = true; shown = null; return; }
  if (!box) build(card, before);
  if (!shown || shown.spot !== what.spot) picked = null;
  shown = what; box.hidden = false; box.querySelector(".weekLoad").onclick = what.onAsk; draw();
}
