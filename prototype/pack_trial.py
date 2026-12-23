"""Puts the new page together as a trial for the folder trial/ of the public site:
    python3 prototype/pack_trial.py <site folder> <region folder> <target folder> [--other-days] [ticket=<address>]
ticket=<address>: the page that has "D-Ticket only", seen from the one packed here; whoever had chosen it is told and gets the way there.
<site folder>: the data the regions were made from, with regions.json and data/regions-* of the timetables cut into regions.
<region folder>: the output of build_regions.mjs for the same data. Everything the page can ask for is copied, so that the trial does not depend on
later updates of the site; only the libraries are those of the site, one folder up. The trial keeps nothing where the public page looks: every name in
the browser's storage is its own. The regions lie in a folder named after their content, so no browser mixes them with older ones."""
import json, pathlib, re, shutil, sys
site, regions, target = (pathlib.Path(one).resolve() for one in sys.argv[1:4]); otherDays = "--other-days" in sys.argv; ticketPage = next((one[7:] for one in sys.argv if one.startswith("ticket=")), "")
here = pathlib.Path(__file__).resolve().parent; web = here.parent / "web"
if target.exists() and any(target.iterdir()): sys.exit("The target folder is not empty")
(target / "data").mkdir(parents=True)

manifest, countries, cut, index = (json.loads(path.read_text()) for path in (site / "manifest.json", site / "countries.json", site / "regions.json", regions / "index.json"))
if countries.get("sets"): sys.exit("The trial is made without the additional sets; take them out of countries.json before the regions are made")
folder = "regions-" + index["mark"]
MISSING = ("This is a trial of the new page, with all 19 countries always on. Still missing: " + ("" if otherDays else "Friday to Sunday, ")
           + "“D-Ticket only”, and the city networks of Paris and Lyon (times in those two cities are too long).")

changes = {
    "settings.js": [(r'"germany-travel-times-(results-|data-)?v1"', lambda found: '"travel-times-trial-' + (found[1] or "") + 'v1"', 3),
                    (r', \{ key: "deutschlandticket", label: "D-Ticket only" \}', "", 1)],
    "keptsearches.js": [(r'"travel-times-kept-searches"', '"travel-times-trial-kept-searches"', 1)],
    "main.js": [(r'"germany-travel-times-v1-trials"', '"travel-times-trial-v1-trials"', 1)],
    "regionmap.js": [(r'folder = "regions/"', f'folder = "{folder}/"', 1)],
    "tileworker.js": [(r'"vendor/', '"../vendor/', 1)],
}
if not otherDays: changes["settings.js"].append((r'(export const KINDS_OF_DAY = \[\s*\{[^}]*\})[^\]]*\]', r"\1]", 1))
if ticketPage: changes["settings.js"].append((r'TICKET_PAGE = ""', lambda found: "TICKET_PAGE = " + json.dumps(ticketPage), 1))
used, open_ = set(), ["main.js", "tileworker.js", "regionsearch.js", "regionhelper.js"]
while open_:                                      # only the modules that are really used
    name = open_.pop()
    if name in used: continue
    used.add(name); text = (web / name).read_text(); open_ += re.findall(r'(?:from |import\(|new URL\()"(?:\./)?([a-z]+\.js)"', text)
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
(target / "index.html").write_text(page)
for name in ("style.css", "overview.json", "lists.json"): shutil.copyfile(web / name, target / name)
shutil.copyfile(here / "tiles.wasm", target / "tiles.wasm")
for name in ("manifest.json", "countries.json", "regions.json"): shutil.copyfile(site / name, target / name)
shutil.copytree(regions, target / folder)

# The data files the page can ask for: stations, outlines and links (names, search, borders), and the timetables cut into regions.
wanted = set()
def collect(value, isWanted=False):
    if isinstance(value, dict):
        if isinstance(value.get("file"), str) and isWanted: wanted.add(value["file"])
        for key, one in value.items(): collect(one, isWanted or key in ("stations", "outline"))
    elif isinstance(value, list):
        for one in value: collect(one, isWanted)
    elif isinstance(value, str) and value.startswith("data/regions-"): wanted.add(value)
collect(manifest); collect(countries); collect(cut)
for name in sorted(wanted): (target / name).parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(site / name, target / name)
files = [path for path in target.rglob("*") if path.is_file()]
print(f"{len(files)} files, {sum(path.stat().st_size for path in files) / 1e6:.1f} MB, regions {index['mark']}, {index['tiles']} tiles; modules: {' '.join(sorted(used))}")
