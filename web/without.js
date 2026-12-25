// Behind "More" on the card: what if the line that most trips to or from a spot use there did not run, and which way is left? The search is done by tracesearch.js (traceWithout in trace.js).
// A line is here everything of one kind that goes from one stop to the same next one; names of lines are not in the page's data.
const KINDS = ["bus, tram or boat", "underground or suburban train", "train"], MOST_OFF = 1.5, NO_WAY = 0.05, FAR = 5400;          // FAR: seconds on foot from which the line is not one of this spot

// found: what traceWithout gives, in seconds; value: the minutes on the card. null: the search does not agree with the card, or no line was found again.
export function withoutMinutes(found, value) {
  if (!found.line || !(Math.abs(found.before / 60 - value) <= MOST_OFF)) return null;
  return { ...found, value, then: value + Math.max(0, (found.after - found.before) / 60), lost: found.byStop - found.byStopAfter };
}
const partOf = (share) => (share > 0.95 ? "nearly all trips" : "about " + (share < 0.1 ? Math.round(100 * share) : 5 * Math.round(20 * share)) + "% of the trips");
const between = (stop, next, isFrom) => (stop && next ? " from " + (isFrom ? next + " to " + stop : stop + " to " + next) : stop ? " at " + stop : "");
// names: { stop, next, insteadStop, insteadNext }, texts, "" where the data has none. Returns plain lines of text.
export function withoutLines({ line, instead, value, then, lost, byStopAfter }, names, isFrom, timeText) {
  if (line.walk > FAR) return ["Most trips here use a stop " + timeText(line.walk / 60) + " away on foot, so there is no line here to take out."];
  const lines = ["Without the " + KINDS[line.kind] + between(names.stop, names.next, isFrom) + ", used by " + partOf(line.share) + ":"], more = Math.round(then) - Math.round(value);
  if (byStopAfter < NO_WAY) return [...lines, "no way left by public transport."];
  lines.push(more < 1 ? "as quick as before, " + timeText(then) + "." : timeText(then) + " instead of " + timeText(value) + "." + (lost > NO_WAY ? " At some hours no way is left; they count as on foot or a whole day." : ""));
  if (instead) lines.push("Way out: " + KINDS[instead.kind] + between(names.insteadStop, names.insteadNext, isFrom) + ", " + timeText(instead.walk / 60) + " on foot " + (isFrom ? "at the end" : "to get there") + " (" + partOf(instead.share) + ").");
  return lines;
}
// The same in a few words, for a card with several places: each has a line of its own.
export function withoutLine({ line, value, then, lost, byStopAfter }, timeText) {
  if (line.walk > FAR) return "no line near enough to take out";
  if (byStopAfter < NO_WAY) return "no way left by public transport";
  return Math.round(then) - Math.round(value) < 1 ? "as quick as before, " + timeText(then) : timeText(then) + " instead of " + timeText(value) + (lost > NO_WAY ? ", at some hours no way left" : "");
}
