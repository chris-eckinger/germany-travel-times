# Trial "The other direction, ready in advance": puts it into a copy of web/ of the branch claude/always-on-tiles, commit 1ca4d68.
# Usage: python3 other-side.py FOLDER, then open the page with #trials=1&otherside=on. Every text to be replaced must occur exactly once.
import sys
base=sys.argv[1]+'/'
def sub(f,pairs):
    s=open(base+f).read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(base+f,'w').write(s)
sub('settings.js',[('export const TRIALS = [];','export const TRIALS = [{ key: "otherside", label: "The other direction", options: [{ key: "off", label: "As now" }, { key: "on", label: "Ready in advance" }], default: "off" }];')])
sub('regionmap.js',[
 ('let target = new Map(), watchedTiles','let ahead = new Map(), target = new Map(), watchedTiles'),
 ('    if (state.searching && target.has(state.searching.key)) return;\n','    if (state.searching && (target.has(state.searching.key) || ahead.has(state.searching.key) && ![...target.keys()].some((key) => { const one = searches.get(key); return one && !one.isBegun && one.access; }))) return;\n'),
 ('const next = open.find((one) => one.access);','const next = open.find((one) => one.access) || (!open.length && isComplete() ? [...ahead.keys()].map((key) => searches.get(key)).find((one) => one && !one.isBegun && one.access) : undefined);'),
 ('next.isBegun = true; state.searching = next; state.waitingSearches--;','next.isBegun = true; state.searching = next; if (target.has(next.key)) state.waitingSearches--;'),
 ('    forgetFarChunks(now); checkDone();\n  }','    if (ahead.size && isComplete()) workAhead();\n    forgetFarChunks(now); checkDone();\n  }\n'
  '  // What is likely to be asked for next, worked out while nothing else is open. It shows nowhere before it is asked for.\n'
  '  function workAhead() {\n'
  '    for (const [region, name] of neededChunks()) for (const key of ahead.keys()) {\n'
  '      const one = searches.get(key), chunk = chunkOf(region, name); if (!chunk.geometry || chunk.minutes.has(key) || chunk.asked.has(key) || !isAtHand(one, region)) continue;\n'
  '      chunk.asked.add(key); workerFor(region).postMessage({ type: "work", place: one.identifier, region, classes: [name], profiles: index.regions[region].needs.map((need) => profileOf(one, need)) });\n'
  '    }\n  }\n'
  '  function prepare(jobs) {\n'
  '    if (!jobs.length || viewOf(jobs[0]) !== searchFor && search) return;\n'
  '    ahead = new Map(jobs.map((job) => [job.key, job])); const now = performance.now();\n'
  '    for (const job of jobs) { let one = searches.get(job.key); if (!one) { searches.set(job.key, one = { key: job.key, identifier: nextIdentifier++, job, raw: [], packed: [], open: 0, isSearched: false, isBegun: false, access: null, position: null, usedAt: now }); askAccess(one); } one.usedAt = now; }\n'
  '    look(); searchNext();\n  }\n'
  '  const isAheadReady = () => { if (!ahead.size) return false; for (const [region, name] of neededChunks()) { const held = chunks.get(region), chunk = held && held[name]; if (!chunk || ![...ahead.keys()].every((key) => chunk.minutes.has(key))) return false; } return true; };'),
 ('index, tiles, state, chunks, want,','index, tiles, state, chunks, prepare, isAheadReady, want,'),
 ('    target = new Map(jobs.map((job) => [job.key, job]));\n','    target = new Map(jobs.map((job) => [job.key, job])); ahead = new Map();\n'),
])
sub('main.js',[
 ('if (what === "done") { renderSwitches();','if (what === "done") { prepareOtherSide(); renderSwitches();'),
 ('let refreshScheduled = false;','''// Trial "otherside": the opposite direction is worked out while the visitor looks at this one, so that the switch is one picture.
let otherSideTimer = 0;
function prepareOtherSide() {
  clearTimeout(otherSideTimer); if (trialChoice("otherside") !== "on" || regionMap.limits.isPhone) return;
  otherSideTimer = setTimeout(() => {
    if (!regionMap.isComplete()) return;
    const view = { direction: state.direction === "to" ? "from" : "to", kindOfDay: state.kindOfDay, ticketMode: state.ticketMode };
    regionMap.prepare(middleFirst([...targetOfPlaces(view)]).map(([key, { weight, job }]) => Object.assign({}, job, { key, weight })));
  }, 400);
}
let refreshScheduled = false;'''),
])
