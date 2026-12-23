// Finds station names although letters are wrong, missing, doubled or swapped. The way a short piece of DNA is looked up in a genome ("seed and verify"):
// a word with at most k errors, cut into k + 1 pieces, has at least one piece without an error. Only names with such a piece are compared letter by letter.
// Nothing is prepared beforehand and nothing can be missed. names: simplified names (search.js); rank(number): smaller = more important.
const errorsAllowed = (word) => (word.length < 4 ? 0 : word.length < 9 ? 1 : 2);
function piecesOf(word, errors) { const pieces = []; for (let part = 0; part <= errors; part++) pieces.push(word.slice(Math.floor(part * word.length / (errors + 1)), Math.floor((part + 1) * word.length / (errors + 1)))); return pieces; }
// Fewest errors with which word stands anywhere in name (two swapped neighbours count as one), more than limit: limit + 1. A start inside a word costs a little.
let before = new Uint8Array(256), last = new Uint8Array(256), now = new Uint8Array(256);
function errorsIn(word, name, limit) {
  const width = name.length; if (width >= 255) return limit + 1;
  last.fill(0, 0, width + 1);
  for (let row = 1; row <= word.length; row++) {
    now[0] = row; let least = row; const letter = word.charCodeAt(row - 1), previous = row > 1 ? word.charCodeAt(row - 2) : -1;
    for (let at = 1; at <= width; at++) {
      const other = name.charCodeAt(at - 1); let value = last[at - 1] + (letter === other ? 0 : 1);
      if (last[at] + 1 < value) value = last[at] + 1; if (now[at - 1] + 1 < value) value = now[at - 1] + 1;
      if (at > 1 && letter === name.charCodeAt(at - 2) && previous === other && before[at - 2] + 1 < value) value = before[at - 2] + 1;
      now[at] = value; if (value < least) least = value;
    }
    if (least > limit) return limit + 1;
    [before, last, now] = [last, now, before];
  }
  let best = limit + 1; for (let at = 0; at <= width; at++) if (last[at] < best) best = last[at]; return best;
}
export function tolerantSearch(names, question, rank, count = 7) {
  const words = question.split(" ").filter(Boolean).map((word) => { const errors = errorsAllowed(word); return { word, errors, pieces: piecesOf(word, errors) }; });
  words.sort((one, other) => other.pieces[0].length - one.pieces[0].length);                      // the word that says most first
  const found = [];
  for (let number = 0; number < names.length; number++) {
    const name = names[number]; let errors = 0;
    if (!words.every(({ pieces }) => pieces.some((piece) => name.includes(piece)) || pieces.length > 1 && swappedAcross(pieces, name))) continue;
    for (const { word, errors: limit } of words) { const some = name.includes(word) ? 0 : errorsIn(word, name, limit); if (some > limit) { errors = -1; break; } errors += some; }
    if (errors >= 0) found.push([errors * 10 + (name[0] === question[0] ? 0 : 5) + rank(number) + Math.abs(name.length - question.length) / 100, number]);
  }
  found.sort((one, other) => one[0] - other[0]); return found.slice(0, count * 4).map(([, number]) => number);
}
// Two swapped letters may lie on the cut between two pieces: then both are damaged by one error.
function swappedAcross(pieces, name) {
  for (let cut = 1; cut < pieces.length; cut++) { const left = pieces[cut - 1], right = pieces[cut]; if (left.length > 1 && right.length > 1 ? name.includes(left.slice(0, -1) + right[0] + left.at(-1) + right.slice(1)) : name.includes(left.slice(0, -1) + right[0] + left.at(-1))) return true; }
  return false;
}
