"""Puts the prototype page together: python3 prototype/assemble.py <site folder> <region folder> <target folder> <timetables folder>
<timetables folder>: a checkout of the branch claude/always-on-timetables, whose search over timetables cut into regions is used (web/region*.js,
prototype/always-on/site-files-14-countries). All files must come from the same data; the page compares the mark in regions.json. Data are linked, not copied."""
import pathlib, shutil, sys
site, regions, target, timetables = (pathlib.Path(one).resolve() for one in sys.argv[1:5])
here = pathlib.Path(__file__).resolve().parent; web = here.parent / "web"
target.mkdir(parents=True, exist_ok=True)
for path in web.iterdir():
    if path.suffix in (".js", ".css"): shutil.copy(path, target / path.name)
for path in [one for one in here.glob("*.js") if not one.name.endswith("_part.js")] + [here / "index.html", here / "tiles.wasm"]: shutil.copy(path, target / path.name)
for name in ("regionsearch.js", "regionhelper.js", "regions.js", "directwalk.js"): shutil.copy(timetables / "web" / name, target / name)
cut = timetables / "prototype/always-on/site-files-14-countries"; shutil.copy(cut / "regions.json", target / "regions.json")
(target / "data").mkdir(exist_ok=True)
for path in [*(site / "data").iterdir(), *(cut / "data").iterdir()]:
    if not (target / "data" / path.name).is_symlink(): (target / "data" / path.name).symlink_to(path)
for name, source in {"vendor": site / "vendor", "manifest.json": site / "manifest.json", "countries.json": site / "countries.json", "regions": regions}.items():
    if not (target / name).is_symlink(): (target / name).symlink_to(source)
# Three tile sizes at once instead of two (the published page needs only two).
view = (target / "mapview.js").read_text()
for name, value in (("nearestOfKind", "-1"), ("distanceOfKind", "Infinity")):
    two = f"{name} = [{value}, {value}]"
    if view.count(two) != 1: sys.exit("mapview.js has changed: " + name)
    view = view.replace(two, f"{name} = [{value}, {value}, {value}]")
(target / "mapview.js").write_text(view)
