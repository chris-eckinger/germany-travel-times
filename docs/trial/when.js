// The hours of the trip picker (newpicker.js draws it), and their words. They are those of setting off (or of arriving); a stretch is { from, length }, it may run over midnight. Its parts of
// the day stand in for the visitor's, which stay as they are (main.js: settleWhen).
const HOURS = 24, clock = (hour) => (hour % HOURS) + ":00", lastMinute = ({ from, length }) => (from + length - 1) % HOURS + ":59";      // the hour 18 lasts until 18:59; "to 19:00" made people wonder at ± 1 h around 17:00
const spanOf = (one) => clock(one.from) + "\u2013" + lastMinute(one);
export const hoursOf = (from, length) => Array.from({ length }, (_, at) => (from + at) % HOURS);
// "Any time" alone has a weight: without a part chosen the average is that of its hours, every hour alike. The others are there for the card, which names those that stand out.
export const START_HOURS = hoursOf(6, 15);               // 6 to 20: practically the map of all hours but the night (trials/interface/when/start-hours.md)
export const WHEN_DAYPARTS = [{ name: "Any time", hours: START_HOURS, weight: 1, isWhole: true }, { name: "Morning", hours: hoursOf(6, 5), weight: 0 }, { name: "Daytime", hours: hoursOf(11, 7), weight: 0 }, { name: "Evening", hours: hoursOf(18, 5), weight: 0 }, { name: "Night", hours: hoursOf(23, 7), weight: 0 }];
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
export const nameOfHours = (hours, isArriving) => { const all = stretchesOf(hours); return !all.length ? "no hour" : all[0].length === HOURS ? "day and night" : (isArriving ? "arriving " : "leaving ") + all.map(spanOf).join(", "); };
const DAY_WORDS = { weekday: "Monday to Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday" };
export function whenInWords(hours, kindOfDay, isArriving) {
  const all = stretchesOf(hours), day = ", " + (DAY_WORDS[kindOfDay] || kindOfDay); if (!all.length) return "No hour is chosen, so the map has no times.";
  return (isArriving ? "Arriving " : "Setting off ") + (all[0].length === HOURS ? "at any hour, day and night" : "from " + all.map((one) => clock(one.from) + " to " + lastMinute(one)).join(", or from ")) + day;
}
// One stretch of an odd number of hours has a middle hour: { middle, spread }; anything else, such as hours with gaps, null. A range means the same for arriving as for leaving, so there is one rule.
export function aroundOf(hours) { const all = stretchesOf(hours), { from, length } = all[0] || {}; return all.length === 1 && length % 2 && length < HOURS ? { middle: (from + (length - 1) / 2) % HOURS, spread: (length - 1) / 2 } : null; }
export const hoursAround = (middle, spread) => (2 * spread + 1 >= HOURS ? hoursOf(0, HOURS) : hoursOf((middle - spread + HOURS) % HOURS, 2 * spread + 1));
const spreadWords = (spread) => (spread ? "± " + spread + " h" : "Exact hour");
// "17:00 ± 1 h", "14:00–22:59", "day and night": the hours in a line.
const hoursInFigures = (hours) => { const around = aroundOf(hours), all = stretchesOf(hours); return around && around.spread <= 3 ? clock(around.middle) + (around.spread ? " " + spreadWords(around.spread) : "") : all[0].length === HOURS ? "day and night" : all.map(spanOf).join(", "); };
export const hoursInLine = (hours, isArriving) => (!hours.length ? "no hour chosen" : hours.length === HOURS ? "day and night" : (isArriving ? "arrive " : "leave ") + hoursInFigures(hours));
// Which hours of arrival the page has so far: "" when it has them, else the sentence for the visitor. places: how many count; most: how many a short list has.
export function arrivingNotHere({ places, most }) {
  return places > most ? "“Arrive by” works with up to " + most + " places so far." : "";
}
