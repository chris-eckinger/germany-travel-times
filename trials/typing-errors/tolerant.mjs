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
// All in one go, or (inSteps) with a pause for the page after every few milliseconds; isStillWanted() false: given up, null.
function prepared(question) {
  const words = question.split(" ").filter(Boolean).map((word) => { const errors = errorsAllowed(word); return { word, errors, pieces: piecesOf(word, errors) }; });
  return words.sort((one, other) => other.pieces[0].length - one.pieces[0].length);                      // the word that says most first
}
function look(names, first, last, question, words, rank, found) {
  for (let number = first; number < last; number++) {
    const name = names[number]; let errors = 0;
    if (!words.every(({ pieces }) => pieces.some((piece) => name.includes(piece)) || pieces.length > 1 && swappedAcross(pieces, name))) continue;
    for (const { word, errors: limit } of words) { const some = name.includes(word) ? 0 : errorsIn(word, name, limit); if (some > limit) { errors = -1; break; } errors += some; }
    if (errors >= 0) found.push([errors * 10 + (name[0] === question[0] ? 0 : 5) + rank(number) + Math.abs(name.length - question.length) / 100, number]);
    if (found.length >= 2000) { found.sort((one, other) => one[0] - other[0]); found.length = 200; }          // never one long sort at the end
  }
}
const best = (found, count) => found.sort((one, other) => one[0] - other[0]).slice(0, count * 4).map(([, number]) => number);
export function tolerantSearch(names, question, rank, count = 7) { const found = []; look(names, 0, names.length, question, prepared(question), rank, found); return best(found, count); }
const pause = () => new Promise((go) => { const channel = new MessageChannel(); channel.port1.onmessage = () => { channel.port1.close(); go(); }; channel.port2.postMessage(0); });
export async function tolerantSearchInSteps(names, question, rank, isStillWanted = () => true, count = 7, milliseconds = 8) {
  const found = [], words = prepared(question);
  for (let at = 0, began = performance.now(); at < names.length; at += 500) {
    if (performance.now() - began > milliseconds) { await pause(); if (!isStillWanted()) return null; began = performance.now(); }
    look(names, at, Math.min(at + 500, names.length), question, words, rank, found);
  }
  return best(found, count);
}
// The simplified names of one station file, a thousand at a time and in steps, so that the first search does not hold up the page.
// offsets, bytes: its streams name_offsets and names_utf8. The same names as simplified() in search.js gives one by one.
const LETTERS = { "ß": "ss", "ø": "o", "æ": "ae", "œ": "oe", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" };
export async function namesInSteps(offsets, bytes, names = [], milliseconds = 8) {
  const decoder = new TextDecoder(), count = offsets.length - 1;
  for (let at = 0, began = performance.now(); at < count; at += 1000) {
    if (performance.now() - began > milliseconds) { await pause(); began = performance.now(); }
    const end = Math.min(at + 1000, count), lines = new Uint8Array(offsets[end] - offsets[at] + end - at);
    for (let number = at, to = 0; number < end; number++) { const name = bytes.subarray(offsets[number], offsets[number + 1]); lines.set(name, to); if (name.includes(10)) lines.fill(32, to, to + name.length); to += offsets[number + 1] - offsets[number]; lines[to++] = 10; }
    const text = decoder.decode(lines).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[ßøæœłđðþı]/g, (letter) => LETTERS[letter]).replace(/[^a-z0-9\n]+/g, " ");
    const parts = text.split("\n"); for (let number = 0; number < end - at; number++) names.push(parts[number].trim());
  }
  return names;
}
// search.js changes a few names before it simplifies them: it adds the town to a "Hauptbahnhof" without one and leaves out "Estación de tren".
// Call this once after the last file. nameInFull(number): simplified(fullNameOf(stations, number)) of search.js.
export function completeNames(names, nameInFull) { for (let number = 0; number < names.length; number++) if (names[number].startsWith("hauptbahnhof") || names[number].startsWith("estacion de tren")) names[number] = nameInFull(number); return names; }
// Two swapped letters may lie on the cut between two pieces: then both are damaged by one error.
function swappedAcross(pieces, name) {
  for (let cut = 1; cut < pieces.length; cut++) { const left = pieces[cut - 1], right = pieces[cut]; if (left.length > 1 && right.length > 1 ? name.includes(left.slice(0, -1) + right[0] + left.at(-1) + right.slice(1)) : name.includes(left.slice(0, -1) + right[0] + left.at(-1))) return true; }
  return false;
}
