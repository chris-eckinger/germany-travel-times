"""Trial "rhythm": python3 -I rhythm.py <folder with main.js>. Fits docs/page of 29edef6, alone or after the other trials, before blink.py.
The card names the minutes at which one sets out: "every hour at :12 and :42". The departures of a tile are laid over each other hour by
hour, as astronomers fold the light of a star. No new search: the times of the place are at hand."""
import sys, os
folder = sys.argv[1]
def changed(name, pairs):
    text = open(os.path.join(folder, name), encoding="utf-8").read()
    for old, new in pairs:
        if text.count(old) != 1: sys.exit(f"{name}: found {text.count(old)} times instead of once: {old[:70]}")
        text = text.replace(old, new)
    return name, text
entry = '  { key: "rhythm", label: "Rhythm", options: [{ key: "off", label: "Off" }, { key: "on", label: "Minutes of departure on the card" }], default: "off", look: "Tap a tile: does the line about leaving help you to remember the connection?" },'
results = [
 changed("settings.js", [("export const TRIALS = [", "export const TRIALS = [\n" + entry)]),
 changed("regionmap.js", [
  ("  function sendWork(one, region, classes) {", '  function sendWork(one, region, classes, more = { type: "work" }) {'),
  ('worker.postMessage({ type: "work", place: one.identifier, region, classes, profiles }, buffers);\n  }', '''worker.postMessage({ place: one.identifier, region, classes, profiles, ...more }, buffers);
  }
  // Trial "rhythm": the journeys worth taking of one tile, [leaving, arriving, ...] in seconds, or null while they are not known. Not for long lists.
  const journeysOfTiles = new Map();                                    // place and tile -> the numbers, or null once asked for
  function journeysAt(key, tile) {
    const one = searches.get(key), place = placeOf(tile); if (!one || !place || isLong()) return null;
    const name = one.identifier + "/" + tile; if (journeysOfTiles.has(name)) return journeysOfTiles.get(name);
    if (!isAtHand(one, place.chunk.region) || !chunks.get(place.chunk.region)) return null;
    if (journeysOfTiles.size > 500) journeysOfTiles.clear();
    journeysOfTiles.set(name, null); sendWork(one, place.chunk.region, [place.chunk.name], { type: "journeys", at: place.at, tile }); return null;
  }'''),
  ('    } else if (message.type === "nearest") {', '''    } else if (message.type === "journeys") { journeysOfTiles.set(message.place + "/" + message.tile, message.journeys); onChange("journeys");
    } else if (message.type === "nearest") {'''),
  ("    hoursAt(key, tile, orShown) {", "    journeysAt,\n    hoursAt(key, tile, orShown) {")]),
 changed("tileworker.js", [
  ("const listWork = createListWork({", '''// Trial "rhythm": the journeys worth taking of one tile, door to door, by the rule of evaluate_tiles: whoever stands ready at any second takes the
// one that arrives first, and of those that arrive together the one that leaves last. at: the tile's number in the block.
async function journeys({ place: name, region, classes: [own], at, tile, profiles }) {
  const place = places.get(name), block = await wholeBlockOf(region, own), walks = await walksOf(name).ready, pieces = await joinProfiles(name, profiles), isFrom = place.direction === "from", found = [];
  const directWalk = new Int32Array(1), one = (values) => values.subarray(at, at + 1), restOf = (packed) => (123 - (packed & 127)) * 15;
  fillDirectWalk(place, walks, { count: 1, latitudeE7: one(block.latitudeE7), longitudeE7: one(block.longitudeE7), kinds: one(block.kinds) }, null, directWalk);
  for (let entry = block.offsets[at]; entry < block.offsets[at + 1]; entry++) {
    let station = block.stations[entry], piece = 0; const walk = block.seconds[entry];
    while (station >= pieces[piece].counts.length) station -= pieces[piece++].counts.length;
    const { counts, pairs } = pieces[piece]; let first = 0; for (let before = 0; before < station; before++) first += (counts[before] + 1) & ~1;
    const leave = (pair) => pairs[2 * (first + pair)], arrive = (pair) => pairs[2 * (first + pair) + 1], count = counts[station];
    for (let pair = 0; pair < count; pair++) {
      if (!isFrom) { found.push([leave(pair) - walk + restOf(arrive(pair)), arrive(pair) >> 7]); continue; }
      let arrival = -leave(pair) - restOf(arrive(pair)); for (let later = pair + 1; later < count && -leave(later) - index.mostTakenOff < arrival; later++) arrival = Math.min(arrival, -leave(later) - restOf(arrive(later)));
      found.push([-(arrive(pair) >> 7), arrival + walk]);
    }
  }
  found.sort((first, second) => second[0] - first[0] || first[1] - second[1]);
  const kept = []; let earliest = Infinity;
  for (const [leaving, arriving] of found) if (arriving < earliest) { earliest = arriving; if (arriving - leaving < directWalk[0]) kept.push([leaving, arriving]); }
  postMessage({ type: "journeys", place: name, tile, journeys: Int32Array.from(kept.reverse().flat()) });
}
const listWork = createListWork({'''),
  ('  else if (message.type === "work") await work(message);', '  else if (message.type === "work") await work(message);\n  else if (message.type === "journeys") await journeys(message);')]),
 changed("main.js", [
  ("// The tile's time in each part of the day, once every place is in.", '''// Trial "rhythm": the departures between 6:00 and 20:00 laid over each other, hour by hour and two hours by two hours. A minute counts as
// kept when a journey leaves within one minute of it in at least nine of ten rounds; the earlier minute is named, so that nobody comes too late. Only for one place that counts.
const RHYTHM_FROM = 6 * 60, RHYTHM_TO = 20 * 60;
function rhythmOf(leaving) {
  const during = leaving.filter((minute) => minute >= RHYTHM_FROM && minute < RHYTHM_TO); if (during.length < 4) return { count: during.length };
  for (const period of [60, 120]) {
    const rounds = (RHYTHM_TO - RHYTHM_FROM) / period, kept = [], covered = new Set(), hits = [], said = []; let isWhole = true;
    for (let phase = 0; phase < period; phase++) {
      const near = during.filter((minute) => { const off = Math.abs((minute - RHYTHM_FROM - phase + period) % period); return Math.min(off, period - off) <= 1; }), rows = new Set(near.map((minute) => Math.floor((minute - RHYTHM_FROM - phase + 1 + period) / period)));
      hits.push({ phase, near, exact: near.filter((minute) => (minute - RHYTHM_FROM) % period === phase).length, rows: rows.size, safe: near.some((minute) => (minute - RHYTHM_FROM + 1) % period === phase) ? phase - 1 : phase });
    }
    hits.sort((first, second) => second.rows - first.rows || second.exact - first.exact);
    for (const { phase, near, rows, safe } of hits) if (rows >= 0.9 * rounds && !kept.some((other) => Math.min((phase - other + period) % period, (other - phase + period) % period) <= 2)) { kept.push(phase); said.push(safe); isWhole = isWhole && rows >= rounds; near.forEach((minute) => covered.add(minute)); }
    if (kept.length) return { count: during.length, period, kept: said.map((phase) => (phase + period) % period).sort((first, second) => first - second), isWhole, others: during.length - covered.size };
  }
  return { count: during.length };
}
function rhythmLineOf(tile) {
  const counted = jobsAt(tile); if (trialChoice("rhythm") !== "on" || isComparing() || counted.length !== 1 || wantedJobs().length !== 1) return "";
  const journeys = regionMap.journeysAt(keyOf(counted[0]), tile); if (!journeys) return "";
  const { count, period, kept, isWhole, others } = rhythmOf([...journeys].filter((second, at) => at % 2 === 0).map((second) => Math.floor(second / 60))), two = (minute) => ":" + String(minute % 60).padStart(2, "0"), many = (list) => (list.length > 1 ? list.slice(0, -1).join(", ") + " and " + list[list.length - 1] : list[0]);
  if (!count) return "";
  const from = state.direction === "from" ? counted[0].name : "here", set = "Leave " + from.replace(/&/g, "&amp;").replace(/</g, "&lt;") + " ", time = "6:00 to 20:00";
  if (!kept) return count + (count === 1 ? " trip" : " trips") + " from " + time + ", <b>no fixed minutes</b>";
  if (period === 60 && kept.length > 4) return set + "<b>about every " + Math.round(60 / (count / 14)) + " min</b> (" + time + ")";
  const first = [0, 120].flatMap((more) => kept.map((minute) => (minute < 0 ? minute + period : minute) + RHYTHM_FROM + more)).map((minute) => Math.floor(minute / 60) + two(minute));
  return set + "<b>" + (isWhole ? "" : "almost ") + (period === 60 ? "every hour at " + many(kept.map(two)) : (kept.length > 1 ? "the same minutes every two hours: " : "every two hours: ") + first.join(", ") + ", …") + "</b> (" + time + (others >= 3 ? ", and " + others + " other trips)" : ")");
}
// The tile's time in each part of the day, once every place is in.'''),
  ('  if (tiles.residents(selection.tile)) lines.push(', '  const rhythmLine = rhythmLineOf(selection.tile); if (rhythmLine) lines.push(rhythmLine);\n  if (tiles.residents(selection.tile)) lines.push('),
  ('      if (what === "tiles") { drawSoon(); return; }', '      if (what === "tiles") { drawSoon(); return; }\n      if (what === "journeys") { renderSelection(); return; }')]),
]
for name, text in results: open(os.path.join(folder, name), "w", encoding="utf-8").write(text)
