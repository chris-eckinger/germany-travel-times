// ON TRIAL (suits): "Whom does it suit best?" Each place has a colour, each tile that of the place with the shortest trip, paler the more equal the trips are.
// From ideas/fair-division.md, section 22. The four colours (suitColours in settings.js, the map needs them from the start) keep apart from the colours of the travel times, and from each other also with a red-green weakness
// (OKLab, computed); a line with the names on both sides says the same without any colour.
import { settings } from "./settings-42a7dc763e.js?v=42a7dc763e";
const SUIT_LEVELS = 3;       // strong, middle, pale
const EQUAL_MINUTES = 15, EQUAL_SHARE = 0.75, HALF = 0.5;
// The field of a tile: 3 × the number of the place + the strength. numbers: the number of the place for each of the times.
export function suitOf(times, count, numbers) {
  let shortest = 0, longest = 0; for (let one = 1; one < count; one++) { if (times[one] < times[shortest]) shortest = one; if (times[one] > times[longest]) longest = one; }
  const least = times[shortest], most = times[longest], strength = most - least <= EQUAL_MINUTES || least >= EQUAL_SHARE * most ? 2 : least < HALF * most ? 0 : 1;
  return SUIT_LEVELS * numbers[shortest] + strength;
}
// names: of the places, already safe for HTML.
export const suitLegend = (names, isTo) => "<div class=\"suitHead\"><span></span><span>unequal</span><span>equal</span></div>" + names.map((name, number) => "<div class=\"suitName\"><span class=\"suitWho\" translate=\"no\">" + name + "</span><div class=\"legendBar\">" + settings.suitColours[number].map((colour) => "<span style=\"background:" + colour + "\"></span>").join("") + "</div></div>").join("") +
  "<div class=\"suitWords\">Colour: the place with the shortest trip" + (isTo ? " from there" : "") + ". Strong: another trip takes over twice as long. Pale: about equally long for all.</div>";
