// Trial "usual": is a trip quicker or slower than usual for its distance? Compared with towns of the same country (usualtimes.js), never across a border.
import { KILOMETRES, RARE, SHARES, USUAL } from "./usualtimes-42a7dc763e.js?v=42a7dc763e";

const LEAST_UNUSUAL = 0.8, LEAST_OFF = 0.17;
const HALF = SHARES.length / 2;
export function usualMinutes(country, km) {
  const known = USUAL[country], at = KILOMETRES.findIndex((one) => one >= km); if (!known || at < 0 || (!at && km < KILOMETRES[0])) return NaN;
  if (KILOMETRES[at] === km) return known.minutes[at] ?? NaN;
  const [before, after] = [known.minutes[at - 1], known.minutes[at]]; if (before == null || after == null) return NaN;
  const share = Math.log(km / KILOMETRES[at - 1]) / Math.log(KILOMETRES[at] / KILOMETRES[at - 1]);
  return Math.exp((1 - share) * Math.log(before) + share * Math.log(after));
}
// { ratio, unusual }: the time divided by the usual one, and the share of the country's towns that lie nearer to it. null: nothing to say.
export function unusualTime(country, km, minutes) {
  const ratio = minutes / usualMinutes(country, km); if (!(ratio > 0) || Math.abs(1 - ratio) < LEAST_OFF) return null;
  const { spread } = USUAL[country], beyond = ratio < 1 ? SHARES.slice(0, HALF).filter((share, at) => ratio <= spread[at]).at(0) : SHARES.slice(HALF).filter((share, at) => ratio >= spread[HALF + at]).map((share) => 1 - share).at(-1);
  const unusual = +(1 - 2 * beyond).toFixed(2);                      // twice: the line stands for the quicker ones and for the slower ones
  return unusual >= LEAST_UNUSUAL ? { ratio, unusual } : null;
}
const NEARLY = [[0.55, "in about half the usual time"], [0.71, "about a third quicker than usual"], [0.785, "about a quarter quicker than usual"], [1, "about a fifth quicker than usual"],
  [1.225, "about a fifth slower than usual"], [1.29, "about a quarter slower than usual"], [1.42, "about a third slower than usual"], [1.75, "about half as long again as usual"], [2.4, "about twice as long as usual"], [Infinity, "far slower than usual"]];
export const usualWords = (ratio) => NEARLY.find(([most]) => ratio <= most)[1];
export const roundKilometres = (km) => (km < 50 ? Math.round(km) : km < 200 ? 5 * Math.round(km / 5) : 10 * Math.round(km / 10));

// How unusual a value is in a country, 0 to 1: 1 minus the share of its towns that lie at least as far out. kind: "wait" and "walk" (shares of the time, high is rare), "leave" (minutes of the day, early is rare).
export function rarity(country, kind, value) {
  const limits = USUAL[country]?.[kind]; if (!limits) return 0;
  const beyond = RARE.filter((_, at) => (kind === "leave" ? value <= limits[at] : value >= limits[at])).at(-1); return beyond === undefined ? 0 : +(1 - beyond).toFixed(2);
}
