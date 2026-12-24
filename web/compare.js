// "Compare with here": the map in minutes shorter or longer than at one tile, "here", instead of travel times.
// A scale of its own: blue is shorter, orange longer, near white about the same. The two hues and the steps stay apart in
// simulated red-blind, green-blind and blue-blind vision at the strength of the map (research/reading-maps.md).
// What the page says about it. here: the name of the tile; places: the names of the places that count; isTo: trips to the places.
export const COMPARE_BUTTON = "Where is it quicker than here?", COMPARE_BUTTON_AGAIN = "Compare with this spot instead", COMPARE_END = "Back to travel times";
const LONGEST_NAMES = 44;
export function compareSentence(here, places, isTo, isLongest, isQuickest) {
  if (isQuickest) return "<b>Blue:</b> the quickest of your places is closer than " + (isTo ? "from " : "to ") + here + ". <b>Orange:</b> farther.";
  const names = places.length < 3 && places.join(" and ").length <= LONGEST_NAMES ? places.join(" and ") : "your " + places.length + " places";
  const subject = isLongest ? "the longest trip " + (isTo ? "to " : "from ") + names + " is shorter than " + (isTo ? "from " : "to ") + here : (places.length > 1 ? "on average " : "") + (isTo ? "a quicker way to " + names + " than from " + here : "quicker to reach from " + names + " than " + here);
  return "<b>Blue:</b> " + subject + ". <b>Orange:</b> " + (isLongest ? "longer." : "slower.");
}
// Trial "whom": quicker on average, but for one of the places longer than from "here" by more than so many minutes.
export const ONE_LOSES_COLOUR = "#8d8d8d", ONE_LOSES_MINUTES = 10, isQuickerStep = (step) => step < COMPARE_COLOURS.length >> 1;
const COMPARE_BORDERS = [-120, -60, -30, -10, 10, 30, 60, 120];          // minutes; a step holds its lower border
// Near the place 10 minutes are a large part of the way, so there "about the same" ends at 5.
const NEAR_MINUTES = 30, NEAR_BORDERS = COMPARE_BORDERS.map((border) => (Math.abs(border) === 10 ? border / 2 : border));
export const compareBordersAt = (here) => (here <= NEAR_MINUTES ? NEAR_BORDERS : COMPARE_BORDERS);
export const COMPARE_COLOURS = ["#062a5c", "#2f6fae", "#7fb2dc", "#c3dcef", "#fbfaf6", "#fbd9a8", "#f0a24a", "#c0640f", "#5e2a00"];

// The colour number of every tile: firstNumber + step. A tile beyond 24 hours (no value) has the last step, "longer".
export function compareNumbersOf(values, here, firstNumber) {
  const numbers = new Uint8Array(values.length), borders = compareBordersAt(here);
  for (let tile = 0; tile < values.length; tile++) {
    const difference = values[tile] - here;
    if (difference !== difference) { numbers[tile] = firstNumber + borders.length; continue; }
    let step = 0;
    while (step < borders.length && difference >= borders[step]) step++;
    numbers[tile] = firstNumber + step;
  }
  return numbers;
}
