// Trial "openup": how many residents are reached from a place as time passes, beside what is usual for homes of the same country (openuptimes.js, made by prototype/fit_open_up.mjs).
import { STEPS, USUAL_REACH } from "./openuptimes-42a7dc763e.js?v=42a7dc763e";

export const CURVE = Array.from({ length: 23 }, (_, at) => 30 + 15 * at);           // minutes: every quarter of an hour from half an hour to 6 h
const hours = (minutes) => (minutes < 60 ? minutes + " min" : Math.floor(minutes / 60) + " h" + (minutes % 60 ? " " + minutes % 60 : ""));
// One digit, two after a leading 1: the residents are counted from one tile in seven, which can be a fifth off. 2,628,164 becomes "3 million", 1,430,000 "1.4 million".
export function peopleText(people) {
  if (people < 100) return "hardly anybody"; const size = 10 ** Math.floor(Math.log10(people)), step = people < 2 * size ? size / 10 : size, rounded = Math.round(people / step) * step;
  return rounded >= 1e6 ? +(rounded / 1e6).toFixed(1) + " million" : rounded.toLocaleString("en");
}
// The usual range of a country after so many minutes, [low, high]: from half of all homes one reaches a number between the two. Between the measured steps it goes evenly by the ratio.
export function usualReach(country, minutes) {
  const known = USUAL_REACH[country], after = STEPS.findIndex((step) => step >= minutes); if (!known || after < 0 || minutes < STEPS[0]) return null;
  if (STEPS[after] === minutes) return known[after]; const share = (minutes - STEPS[after - 1]) / (STEPS[after] - STEPS[after - 1]);
  return [0, 1].map((side) => Math.exp((1 - share) * Math.log(Math.max(1, known[after - 1][side])) + share * Math.log(Math.max(1, known[after][side]))));
}
// One sentence for a moment. place, inCountry: names as text; country: "" where nothing usual is known for this view.
export function openUpWords(people, minutes, country, place, inCountry, isFrom) {
  const own = people[CURVE.indexOf(minutes)], range = country ? usualReach(country, minutes) : null;
  const said = (isFrom ? "Within " + hours(minutes) + " of " + place + ": " : "Within " + hours(minutes) + " to " + place + ": ") + (own < 100 ? "" : "about ") + peopleText(own) + (own < 100 ? "" : " people") + ".";
  return said + (range ? " From half of all homes in " + inCountry + " it is " + peopleText(range[0]) + " to " + peopleText(range[1]) + "." : "");
}
const WIDTH = 300, HEIGHT = 168, LEFT = 38, RIGHT = 10, TOP = 8, BOTTOM = 20;
const across = (minutes) => LEFT + (minutes - CURVE[0]) / (CURVE.at(-1) - CURVE[0]) * (WIDTH - LEFT - RIGHT);
export const minutesAt = (share) => { const wanted = CURVE[0] + (share * WIDTH - LEFT) / (WIDTH - LEFT - RIGHT) * (CURVE.at(-1) - CURVE[0]); return CURVE.reduce((best, one) => (Math.abs(one - wanted) < Math.abs(best - wanted) ? one : best)); };
// The picture: each line of the grid is ten times the one below. The usual range as a grey band, the place as a line, a dot at the chosen moment.
export function openUpPicture(people, minutes, country) {
  const band = country ? CURVE.map((at) => usualReach(country, at)) : [], all = [...people, ...band.flat()].filter((one) => one >= 100), low = Math.floor(Math.log10(Math.min(1e4, ...all))), high = Math.ceil(Math.log10(Math.max(1e6, ...all)));
  const up = (count) => HEIGHT - BOTTOM - (Math.log10(Math.max(count, 10 ** low)) - low) / (high - low) * (HEIGHT - TOP - BOTTOM), point = (at, count) => across(at).toFixed(1) + "," + up(count).toFixed(1);
  const names = { 2: "100", 3: "1,000", 4: "10,000", 5: "100,000", 6: "1 m", 7: "10 m", 8: "100 m", 9: "1,000 m" }; let marks = "";
  for (let power = low; power <= high; power++) marks += '<line class="grid" x1="' + LEFT + '" x2="' + (WIDTH - RIGHT) + '" y1="' + up(10 ** power) + '" y2="' + up(10 ** power) + '"/><text x="' + (LEFT - 4) + '" y="' + (up(10 ** power) + 3) + '" text-anchor="end">' + names[power] + "</text>";
  for (let hour = 1; hour <= 6; hour++) marks += '<text x="' + across(60 * hour) + '" y="' + (HEIGHT - 5) + '" text-anchor="middle">' + hour + " h</text>";
  if (band.length) marks += '<polygon class="usual" points="' + [...CURVE.map((at, number) => point(at, band[number][0])), ...CURVE.map((at, number) => point(at, band[number][1])).reverse()].join(" ") + '"/>';
  const own = people[CURVE.indexOf(minutes)];
  return '<svg viewBox="0 0 ' + WIDTH + " " + HEIGHT + '" aria-hidden="true">' + marks + '<polyline class="own" points="' + CURVE.map((at, number) => point(at, people[number])).join(" ") + '"/><line class="moment" x1="' + across(minutes) + '" x2="' + across(minutes) + '" y1="' + TOP + '" y2="' + (HEIGHT - BOTTOM) + '"/><circle class="own" r="4.5" cx="' + across(minutes) + '" cy="' + up(own) + '"/></svg>';
}
