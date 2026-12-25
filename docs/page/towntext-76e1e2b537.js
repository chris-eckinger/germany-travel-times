// The words of the list of towns: what a row says, the text for a chat and the cells for a spreadsheet. Only words, nothing of the page.
// view: { isLongest, isTo, who: the places in one phrase, names: [one per place], settings: "Public transport, Mon–Thu, …, one way", address }; the rows as web/townlist.js gives them.
import { minutesText } from "./combine-76e1e2b537.js?v=76e1e2b537";

export const MOST_NAMED = 6;                         // up to so many places each one's time stands in a row; from there on only the longest
const CITY = 100000, TOWN = 2000;
const many = (number) => number.toLocaleString("en");
export const timeText = (minutes) => minutesText(minutes < Infinity ? minutes : NaN);
export const nameText = ({ name, region }) => name + (region ? " (" + region + ")" : "");
const longestOf = (times) => { const place = times.reduce((most, time, at) => (time > times[most] ? at : most), 0); return { place, time: times[place] }; };

// The own time of every place; from seven on the longest and whose it is. "" with one place and while the times are not there.
export function placesText({ times, longest }, { names, isLongest, isTo }) {
  if (names.length < 2 || !times && !(longest && names.length > MOST_NAMED)) return "";
  if (names.length <= MOST_NAMED) return names.map((name, at) => name + " " + timeText(times[at])).join(" · ");
  const { place, time } = longest || longestOf(times); return "longest " + (isLongest ? "" : timeText(time) + " ") + (isTo ? "to " : "from ") + names[place];
}
export function sizeText({ people, nearby, city }) {
  const size = city ? "in or next to " + city.name + ", " + many(city.people) : people ? (people >= CITY ? "city" : people >= TOWN ? "town" : "village") + " of " + many(people) : "";
  return [size, many(nearby || 0) + " live within 1\u00a0km"].filter(Boolean).join(" · ");
}

const headline = ({ isLongest, isTo, who, names }) => (names.length < 2 ? "Travel time " : isLongest ? "Longest trip " : "Average trip ") + (isTo ? "to " : "from ") + who;
// listed: how many towns the list has; isMarked: the rows are those the visitor marked.
export function chatText(rows, view, { listed, isMarked }) {
  const isLong = view.names.length > MOST_NAMED, isPair = view.names.length > 1 && !isLong;
  const towns = rows.map((row) => { const own = placesText(row, view), first = nameText(row.town) + " " + timeText(row.time); return !own ? first : first + (isLong ? ", " : "\n") + own; });
  const count = isMarked ? "" : rows.length < listed ? "The quickest " + many(rows.length) + " of " + many(listed) + " towns" : listed > 1 ? "All " + many(listed) + " towns in colour on the map, the quickest first" : "";
  return [headline(view), view.settings, "", towns.join(isPair ? "\n\n" : "\n"), "", ...(count ? [count] : []), "Make your own map: " + view.address].join("\n");
}
// First row: the headings. Times as h:mm, numbers without separators; an empty cell where nothing is known.
export function tableCells(rows, view) {
  const clock = (minutes) => (minutes < Infinity ? Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0") : "over 24 h"), isAlone = view.names.length < 2;
  return [["Town", isAlone ? "Travel time" : view.isLongest ? "Longest" : "Average", ...(isAlone ? [] : view.names), "City size", "People within 1 km"],
    ...rows.map(({ town, time, times }) => [nameText(town), clock(time), ...(isAlone ? [] : view.names.map((_, at) => (times ? clock(times[at]) : ""))), String((town.city ? town.city.people : town.people) || ""), String(town.nearby ?? "")])];
}
