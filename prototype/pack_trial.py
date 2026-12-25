"""Puts the new page together as a trial for the folder trial/ of the public site:
    python3 prototype/pack_trial.py <site folder> <region folder> <target folder> [--other-days] [ticket=<address>]
ticket=<address>: the page that has "D-Ticket only", seen from the one packed here; whoever had chosen it is told and gets the way there.
<site folder>: the data the regions were made from, with regions.json and data/regions-* of the timetables cut into regions.
<region folder>: the output of build_regions.mjs for the same data. Everything the page can ask for is copied, so that the trial does not depend on
later updates of the site; only the libraries are those of the site, one folder up. The trial keeps nothing where the public page looks: every name in
the browser's storage is its own. The regions lie in a folder named after their content, so no browser mixes them with older ones."""
import hashlib, json, pathlib, re, shutil, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from trains_per_station import write_trains
site, regions, target = (pathlib.Path(one).resolve() for one in sys.argv[1:4]); otherDays = "--other-days" in sys.argv; ticketPage = next((one[7:] for one in sys.argv if one.startswith("ticket=")), "")
here = pathlib.Path(__file__).resolve().parent; web = here.parent / "web"
if target.exists() and any(target.iterdir()): sys.exit("The target folder is not empty")
(target / "data").mkdir(parents=True)

manifest, countries, cut, index = (json.loads(path.read_text()) for path in (site / "manifest.json", site / "countries.json", site / "regions.json", regions / "index.json"))
if not (regions / "summits.json").exists(): sys.exit("The points of the trial \"minutes on the map\" are missing: node prototype/fit_summits.mjs <region folder>")
if any(one["tiles"] and not one.get("shape") for one in index["regions"]): sys.exit("The shapes by region are missing: node prototype/split_shapes.mjs <region folder>")
if not index.get("names"): sys.exit("The names by region are missing: node prototype/names_by_region.mjs <site folder> <region folder> web")
# Additional sets (Paris and Lyon) come along if the region folder has their files (build_set_regions.mjs) and the site theirs (regions-set-<key>.json).
sets = {one["key"]: (json.loads((regions / f"set-{one['key']}.json").read_text()), json.loads((site / f"regions-set-{one['key']}.json").read_text())) for one in countries.get("sets", []) if (regions / f"set-{one['key']}.json").exists()}
if len(sets) < len(countries.get("sets", [])): sys.exit("An additional set has no region files: make them, or take the set out of countries.json")
for ofMap, _ in sets.values():
    if ofMap["general"] != index["mark"]: sys.exit("The files of an additional set were made for other regions")
folder = "-".join(["regions", index["mark"], *(ofMap["mark"][:8] for ofMap, _ in sets.values())])
# "D-Ticket only" is offered if the timetables of the regions have it.
hasTicket = "deutschlandticket" in cut["tickets"]
if hasTicket and ticketPage: sys.exit("The timetables have “D-Ticket only”: leave ticket= out")
missing = [*([] if otherDays else ["Friday to Sunday"]), *([] if hasTicket else ["“D-Ticket only”"]), *([] if sets else ["the city networks of Paris and Lyon (times in those two cities are too long)"])]
MISSING = f"This is a trial of the new page, with all {len(countries['countries']) + 1} countries always on." + (" Still missing: " + ", ".join(missing) + "." if missing else "")

changes = {
    "settings.js": [(r'"germany-travel-times-(results-|data-)?v1"', lambda found: '"travel-times-trial-' + (found[1] or "") + 'v1"', 3)],
    "keptsearches.js": [(r'"travel-times-kept-searches"', '"travel-times-trial-kept-searches"', 1)],
    "main.js": [(r'"germany-travel-times-v1-trials"', '"travel-times-trial-v1-trials"', 1)],
    "regionmap.js": [(r'folder = "regions/"', f'folder = "{folder}/"', 1), *((f'"{old}"', f'"../tiles/{index[key]}"', 1) for old, key in (("shapes.bin", "shapes"), ("stations-map.bin", "stationsMap")) if index.get(key))],
    "tileworker.js": [(r'"vendor/', '"../vendor/', 1)],
}
if not otherDays: changes["settings.js"].append((r'(export const KINDS_OF_DAY = \[\s*\{[^}]*\})[^\]]*\]', r"\1]", 1))
if not hasTicket: changes["settings.js"].append((r', \{ key: "deutschlandticket", label: "D-Ticket only" \}', "", 1))
if ticketPage: changes["settings.js"].append((r'TICKET_PAGE = ""', lambda found: "TICKET_PAGE = " + json.dumps(ticketPage), 1))
used, open_ = set(), ["main.js", "tileworker.js", "regionsearch.js", "regionhelper.js"]
while open_:                                      # only the modules that are really used
    name = open_.pop()
    if name in used: continue
    used.add(name); text = (web / name).read_text(); open_ += re.findall(r'(?:from |import\(|new URL\()"(?:\./)?([a-z_]+\.js)"', text)
    for old, new, times in changes.get(name, []):
        text, count = re.subn(old, new, text)
        if count != times: sys.exit(f"{name} has changed: {old} found {count} times")
    (target / name).write_text(text)

page = (web / "index.html").read_text()
def change(old, new):
    global page
    page, count = re.subn(old, new, page)
    if not count: sys.exit("index.html has changed: " + old)
change(r'<meta (property="og:|name="twitter:|name="description")[^\n]*\n', ""); change("<title>[^<]*</title>", '<title>Travel Times: trial</title>\n<meta name="robots" content="noindex">')
change(r'"(vendor/|icon-|legal-notice|privacy)', r'"../\1')
change(r'(<div id="panelBody">\n)', r'\1      <section><div class="note" id="trialNote"><b>Trial.</b> ' + MISSING + "</div></section>\n")
change("germany-travel-times-v1-trials", "travel-times-trial-v1-trials")
(target / "index.html").write_text(page)
for name in ("style.css", "newdesign.css", "overview.json", "lists.json", "listtowns.json", "alltowns.json", "townareas.json", "cities.json"): shutil.copyfile(web / name, target / name)
# The program for the tiles is named by its content: a page of before and a page of now never get each other's.
engine = f"tiles-{hashlib.sha256((here / 'tiles.wasm').read_bytes()).hexdigest()[:10]}.wasm"; shutil.copyfile(here / "tiles.wasm", target / engine)
text = (target / "regionmap.js").read_text()
if text.count('"tiles.wasm"') != 1: sys.exit("regionmap.js has changed: tiles.wasm")
(target / "regionmap.js").write_text(text.replace('"tiles.wasm"', f'"{engine}"'))
# The same for the program that follows single trips (engine/trace); it is loaded only when somebody asks where the time goes.
tracer = f"trace-{hashlib.sha256((web / 'trace.wasm').read_bytes()).hexdigest()[:10]}.wasm"; shutil.copyfile(web / "trace.wasm", target / tracer)
text = (target / "tracesearch.js").read_text()
if text.count('"trace.wasm"') != 1: sys.exit("tracesearch.js has changed: trace.wasm")
(target / "tracesearch.js").write_text(text.replace('"trace.wasm"', f'"{tracer}"'))
for name in ("manifest.json", "countries.json", "regions.json"): shutil.copyfile(site / name, target / name)
# The licences kept on this site, which the credits lead to: a notice like the MIT licence has to come along. A missing one stops here.
for name in sorted(set(re.findall(r'"licence_url": ?"(?!https?:)([^"]+)"', (site / "countries.json").read_text()))): shutil.copyfile(site / name, target / name)
for key in sets: shutil.copyfile(site / f"regions-set-{key}.json", target / f"regions-set-{key}.json")
(target / folder).mkdir()
# What is named after its content lies in one folder that all versions share, so a returning visitor loads only what has changed. The lists that name those
# files (index.json, set-*.json) stay in the folder of this version: a page that was open during an update goes on with its own.
POOL, byContent = "tiles", {path.name for path in regions.iterdir() if re.search(r"\.[0-9a-f]{10}\.bin$", path.name)}
(target / POOL).mkdir()
def named(value):
    if isinstance(value, dict): return {named(key): named(one) for key, one in value.items()}
    if isinstance(value, list): return [named(one) for one in value]
    return f"../{POOL}/{value}" if value in byContent else value
for path in regions.iterdir():
    if path.name in byContent: shutil.copyfile(path, target / POOL / path.name)
    elif path.suffix == ".json": (target / folder / path.name).write_text(json.dumps(named(json.loads(path.read_text())), ensure_ascii=False, separators=(",", ":")))
    else: shutil.copyfile(path, target / folder / path.name)
write_trains(site, target)                       # for the order of the station search

# The data files the page can ask for: stations, outlines and links (names, search, borders), and the timetables cut into regions.
wanted = set()
def collect(value, isWanted=False):
    if isinstance(value, dict):
        if isinstance(value.get("file"), str) and isWanted: wanted.add(value["file"])
        for key, one in value.items(): collect(one, isWanted or key in ("stations", "outline", "between"))
    elif isinstance(value, list):
        for one in value: collect(one, isWanted)
    elif isinstance(value, str) and value.startswith("data/regions-"): wanted.add(value)
collect(manifest); collect(countries); collect(cut)
for _, ofSearch in sets.values(): collect(ofSearch)
for name in sorted(wanted): (target / name).parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(site / name, target / name)
files = [path for path in target.rglob("*") if path.is_file()]
asked = {name for script in target.glob("*.js") for name in re.findall(r'downloadJson\("([\w-]+\.json)"\)', script.read_text())}; lacking = sorted(name for name in asked if not (target / name).exists() and not name.startswith("train"))
if lacking: sys.exit("The page asks for files that are not in the packed folder: " + ", ".join(lacking))      # trains*.json are written by the next line's program
print(f"{len(files)} files, {sum(path.stat().st_size for path in files) / 1e6:.1f} MB, regions {index['mark']}, {index['tiles']} tiles; modules: {' '.join(sorted(used))}")
