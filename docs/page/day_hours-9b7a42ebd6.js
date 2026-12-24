// Trial "hours": how long the trip takes for each hour of leaving, as 24 small bars in the map's colours, and the hours in which it takes no longer than usual. Observers plan a
// night like this: how high a star stands, hour by hour. Loaded when a card needs it.
const HOURS = 24, clock = (hour) => (hour % HOURS) + ":00";

// The longest run of hours, also over midnight, that take at most 15% or 20 minutes longer than the middle one of the usual hours: { from, length }.
export function goodHours(times, isUsual) {
  const usual = times.filter((time, hour) => isUsual[hour]).map((time) => (time === time ? time : Infinity)).sort((one, other) => one - other); if (!usual.length) return { from: 0, length: 0 };
  const middle = usual[Math.floor((usual.length - 1) / 2)], limit = Math.max(middle + 20, 1.15 * middle), isGood = (hour) => times[hour % HOURS] <= limit;
  let from = 0, length = 0;
  for (let start = 0; start < HOURS; start++) { let run = 0; while (run < HOURS && isGood(start + run)) run++; if (run > length) { from = start; length = run; } }
  return { from, length };
}
// times: 24 minutes by the hour of leaving, NaN: no connection within 24 hours; isUsual: the hours of the day's average; isShown: those in the value the map shows, the others are
// pale. shift: hours that the clock where one leaves is ahead of the page's; null: not one clock for all, then the page's own is named. start: "Köln", "your places", "here".
export function hoursChart({ times, isUsual, isShown, shift, start, colourOf, noColour, minutesText, escapeText }) {
  const local = (list) => list.map((_, hour) => list[(hour - (shift || 0) + HOURS) % HOURS]), own = local(times), usual = local(isUsual), shown = local(isShown), known = own.filter((time) => time === time);
  if (!known.length) return "";
  const most = Math.max(...known), { from, length } = goodHours(own, usual), isInside = (hour) => (hour - from + HOURS) % HOURS < length;
  // Said only where it helps: some usual hour is not good, or another one costs an hour more.
  const mean = own.reduce((sum, time, hour) => sum + (isInside(hour) ? time : 0), 0) / length, helps = length > 0 && length < HOURS && own.some((time, hour) => !isInside(hour) && (usual[hour] || !(time <= mean + 60)));
  const named = shift === null ? " (Central European Time)" : "", text = helps ? "Good hours to leave " + escapeText(start) + ": <b>" + clock(from) + " to " + clock(from + length) + "</b>" + named : "";
  const words = "Travel time by the hour of leaving " + start + named + ". " + own.map((time, hour) => clock(hour) + ": " + minutesText(time)).join(", ") + ".";
  const bars = own.map((time, hour) => "<i title=\"" + clock(hour) + " to " + clock(hour + 1) + ": " + minutesText(time) + "\"" + (shown[hour] ? "" : " class=\"notCounted\"") + " style=\"height:" + (time === time ? Math.max(4, 100 * time / most) : 100).toFixed(0) + "%;background:" + (time === time ? colourOf(time) : noColour) + "\"></i>").join("");
  return "<span class=\"hoursChart\"><span class=\"hoursBars\" role=\"img\" aria-label=\"" + escapeText(words) + "\">" + bars + "</span><span class=\"hoursAxis\" aria-hidden=\"true\"><i data-hour=\"0\"></i><i data-hour=\"6\"></i><i data-hour=\"12\"></i><i data-hour=\"18\"></i><i data-hour=\"24 h\"></i></span>" + text + "</span>";
}
