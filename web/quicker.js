// Trial "quicker": is there another spot that is quicker for every one of the places? No rule for what is fair is needed,
// so weights do not count. The idea and the words come from ideas/fair-division.md, section 1. Uses nothing else of the page.
export const LEAST_SAVING = 10;                      // minutes, for the sentence in the card and for the frame on the map
const STEP = 5;                                      // the card rounds down to so many minutes

// The largest number of minutes that one single other tile saves every place at least; 0 when that is below LEAST_SAVING.
// timesOf: per place a function tile -> minutes (NaN: no connection); count: number of tiles; isInhabited(tile).
export function savingForAll(timesOf, tile, count, isInhabited) {
  const here = timesOf.map((timeOf) => timeOf(tile)); let most = 0;
  if (here.some((time) => time !== time)) return NaN;
  for (let other = 0; other < count; other++) {
    let least = Infinity;
    for (let place = 0; place < here.length; place++) { const saving = here[place] - timesOf[place](other); if (!(saving >= LEAST_SAVING && saving > most)) { least = 0; break; } if (saving < least) least = saving; }
    if (least > most && isInhabited(other)) most = least;
  }
  return most;
}
// 1 for every tile that saves each place at least LEAST_SAVING minutes, also where nobody lives, so that the frame has no holes.
export function tilesQuickerForAll(timesOf, tile, count) {
  const here = timesOf.map((timeOf) => timeOf(tile)), marks = new Uint8Array(count);
  for (let other = 0; other < count; other++) { let place = 0; while (place < here.length && here[place] - timesOf[place](other) >= LEAST_SAVING) place++; if (place === here.length) marks[other] = 1; }
  return marks;
}
const minutesInWords = (minutes) => (minutes < 60 ? minutes + " min" : Math.floor(minutes / 60) + " h" + (minutes % 60 ? " " + String(minutes % 60).padStart(2, "0") : ""));   // as the page writes times: 55 min, 1 h 05, 2 h
export function savingSentence(saving, isTo) {
  const places = (isTo ? "to" : "from") + " each of your places.";
  return saving >= LEAST_SAVING ? "Another spot is at least " + minutesInWords(Math.floor(saving / STEP) * STEP) + " quicker " + places : "No other spot is " + LEAST_SAVING + " min quicker " + places;
}
export const framedSentence = (isTo) => "Framed: at least " + LEAST_SAVING + " min quicker " + (isTo ? "to" : "from") + " each of your places.";
