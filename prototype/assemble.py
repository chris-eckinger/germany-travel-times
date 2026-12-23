"""Puts the prototype page together:
    python3 prototype/assemble.py <site folder> <region folder> <target folder> <timetables folder> [--to-publish]
<timetables folder>: a checkout of the branch claude/always-on-timetables, whose search over timetables cut into regions is used (web/region*.js,
prototype/always-on/site-files-14-countries). All files must come from the same data; the page compares the mark in regions.json.
Without --to-publish data are linked. With it everything is copied, and the libraries are those of the site one folder up."""
import pathlib, re, shutil, sys
toPublish = "--to-publish" in sys.argv
site, regions, target, timetables = (pathlib.Path(one).resolve() for one in sys.argv[1:5])
here = pathlib.Path(__file__).resolve().parent; web = here.parent / "web"; cut = timetables / "prototype/always-on/site-files-14-countries"
if target.exists() and any(target.iterdir()): sys.exit("The target folder is not empty")
(target / "data").mkdir(parents=True); (target / "regions").mkdir()

def place(source, name):
    if toPublish: shutil.copyfile(source, target / name)
    else: (target / name).symlink_to(source)

sources = {path.name: path for folder in (web, timetables / "web", here) for path in folder.glob("*.js") if folder != timetables / "web" or path.name in ("regionsearch.js", "regionhelper.js", "regions.js", "directwalk.js")}
used, open_ = set(), ["page.js", "tileworker.js", "regionsearch.js", "regionhelper.js"]
while open_:                                      # only the modules that are really used
    name = open_.pop()
    if name in used: continue
    used.add(name); text = sources[name].read_text(); open_ += re.findall(r'from "\./([a-z]+\.js)"', text)
    def change(old, new):
        global text
        if text.count(old) != 1: sys.exit(f"{name} has changed: {old}")
        text = text.replace(old, new)
    if name == "mapview.js":                      # three tile sizes at once instead of two (the published page needs only two)
        change("nearestOfKind = [-1, -1]", "nearestOfKind = [-1, -1, -1]"); change("distanceOfKind = [Infinity, Infinity]", "distanceOfKind = [Infinity, Infinity, Infinity]")
        change("attributionControl: false });", "attributionControl: false, maxTileCacheSize: 20 });")      # parts of the street map kept out of view
    if name == "data.js":                         # keeps nothing in the browser's storage, which it would share with the public page
        change("return self.caches ? await self.caches.open(settings.dataCacheName) : null;", "return null;")
    if toPublish: text = text.replace('"vendor/', '"../vendor/')
    (target / name).write_text(text)
page = (here / "index.html").read_text(); (target / "index.html").write_text(page.replace('"vendor/', '"../vendor/') if toPublish else page)
shutil.copyfile(web / "style.css", target / "style.css"); shutil.copyfile(here / "tiles.wasm", target / "tiles.wasm"); shutil.copyfile(cut / "regions.json", target / "regions.json")
for name in ("manifest.json", "countries.json"): shutil.copyfile(site / name, target / name)
for path in (cut / "data").iterdir(): place(path, "data/" + path.name)
for path in regions.iterdir(): place(path, "regions/" + path.name)
if not toPublish: (target / "vendor").symlink_to(site / "vendor")
