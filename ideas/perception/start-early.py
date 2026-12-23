# Trial "Start early": puts it into a copy of the page. Usage: python3 start-early.py FOLDER (a copy of web/ or docs/ of 23 December 2026).
# Then open the page with #trials=1&ahead=on. Every text to be replaced must occur exactly once, otherwise it stops.
import sys
base=sys.argv[1]+'/'
def sub(f,pairs):
    s=open(base+f).read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(base+f,'w').write(s)
sub('settings.js',[('export const TRIALS = [\n','''export const TRIALS = [
  { key: "ahead", label: "Start early", options: [{ key: "off", label: "As now" }, { key: "on", label: "While you choose" }], default: "off",
    look: "The page begins with the first search result while you are still reading the list. Look for how long the map takes after you add the place." },
''')])
sub('calculations.js',[
('  let wanted = [], nextIdentifier = 1,','''  // A place the visitor will probably add (the first search result, the point just picked): calculated while nothing else is open.
  // Nobody is told about it, and it is kept in the browser only when it is really wanted.
  let guessed = null;
  let wanted = [], nextIdentifier = 1,'''),
('    const running = engines.filter((engine) => engine.running).map((engine) => engine.running).sort(','    const running = engines.filter((engine) => engine.running && !engine.running.guess).map((engine) => engine.running).sort('),
('    const isFiner = !open.length && finer.jobs.length > 0, isForeground = open.length > 0 || isFiner;','''    const isFiner = !open.length && finer.jobs.length > 0, isGuess = !open.length && !isFiner && Boolean(guessed) && !hasResult(guessed), isForeground = open.length > 0 || isFiner || isGuess;'''),
('backgroundAllowed ? background.jobs.filter(','isGuess ? (underWay.has(keyOf(guessed)) ? [] : [guessed]) : backgroundAllowed ? background.jobs.filter('),
('background: isBackground, finer: isFiner, tilesChanged','background: isBackground, guess: isGuess, finer: isFiner, tilesChanged'),
('      results.set(keyOf(job), { minutes, usedAt: ++useCounter, isSpread: job.tilesChanged.length > 0, keepSingle: keepSingleResults });\n      if (keepSingleResults && store','      const keepsIt = keepSingleResults && !job.guess;\n      results.set(keyOf(job), { minutes, usedAt: ++useCounter, isSpread: job.tilesChanged.length > 0, keepSingle: keepsIt });\n      if (keepsIt && store'),
('      const openNow = wanted.filter((job) => !hasResult(job));\n','''      const openNow = wanted.filter((job) => !hasResult(job));
      // Guessed right: from here on it is a calculation like any other, or a result to keep.
      for (const job of wanted) { const entry = results.get(keyOf(job)); if (entry && keepSingleResults && store && !entry.keepSingle && !entry.isSpread && !store.has(keyOf(job))) { entry.keepSingle = true; store.writeSingle(keyOf(job), entry.minutes); } }
      if (wanted.length) guessed = null;
'''),
('        if (!engine.running) continue;\n        // Giving way','''        if (!engine.running) continue;
        if (engine.running.guess) {
          if (openNow.some((job) => keyOf(job) === keyOf(engine.running))) engine.running.guess = false;
          else if (openNow.length && engine.running.step !== "tiles") release(engine);           // guessed wrong: it must not hold up what is wanted
          continue;
        }
        // Giving way'''),
('    keyOf,\n    // How many','''    // Loads the timetable of this view, so that the first place does not wait for it.
    warmUp(view) { if (!engines.length && !state.failure) { startEngine(view.kindOfDay, view.ticketMode); describe(); } },
    guess(job) { if (guessed && keyOf(guessed) === keyOf(job)) return; guessed = job; advance(); },
    keyOf,
    // How many'''),
])
sub('main.js',[
('// The ＋ beside a search result: it becomes','''// Trial "ahead": what the visitor will probably add next is begun while they still read (a kitchen that knows the menu).
const startsAhead = () => trialChoice("ahead") === "on" && Boolean(calculations);
function guessNext(latitude, longitude, name) {
  const tile = startsAhead() ? tileAt(tiles, latitude, longitude) : -1;
  if (tile < 0 || countryWithLargeTilesAt(tile) || state.places.some((place) => place.tile === tile)) return;
  calculations.guess({ identifierText: tileIdentifierText(tiles, tile), tile, name, direction: state.direction, kindOfDay: state.kindOfDay, ticketMode: state.ticketMode });
}
// The ＋ beside a search result: it becomes'''),
('  if (moveMap) mapView.showPoint(tiles.latitudeE7[tile] / 1e7, tiles.longitudeE7[tile] / 1e7);\n  renderSelection();\n','  if (moveMap) mapView.showPoint(tiles.latitudeE7[tile] / 1e7, tiles.longitudeE7[tile] / 1e7);\n  renderSelection();\n  if (name || !state.places.length) guessNext(latitude, longitude, state.selection.name);\n'),
('    box.hidden = !answer.results.length;\n','    box.hidden = !answer.results.length;\n    if (answer.results.length && !calculations?.isPhone) guessNext(answer.results[0].latitude, answer.results[0].longitude, answer.results[0].label);\n'),
('  input.addEventListener("focus", () => input.select()); ','  input.addEventListener("focus", () => { if (startsAhead()) calculations.warmUp(state); });\n  input.addEventListener("focus", () => input.select()); '),
])
