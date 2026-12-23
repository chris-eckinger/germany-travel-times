"""Puts the prototype page together: python3 prototype/assemble.py <site folder> <region folder> <target folder>
The search still runs with the timetables and the worker of today's page, to which searchworker_part.js is added. Data are linked, not copied."""
import pathlib, shutil, sys
site, regions, target = (pathlib.Path(one).resolve() for one in sys.argv[1:4])
here = pathlib.Path(__file__).resolve().parent; web = here.parent / "web"
target.mkdir(parents=True, exist_ok=True)
for path in web.iterdir():
    if path.suffix in (".js", ".css"): shutil.copy(path, target / path.name)
for path in [one for one in here.glob("*.js") if not one.name.endswith("_part.js")] + [here / "index.html", here / "tiles.wasm"]: shutil.copy(path, target / path.name)
(target / "searchworker.js").write_text((web / "worker.js").read_text() + (here / "searchworker_part.js").read_text())
for name, source in {"data": site / "data", "vendor": site / "vendor", "manifest.json": site / "manifest.json", "countries.json": site / "countries.json", "regions": regions}.items():
    if not (target / name).is_symlink(): (target / name).symlink_to(source)
# Three tile sizes at once instead of two (the published page needs only two).
view = (target / "mapview.js").read_text()
for name, value in (("nearestOfKind", "-1"), ("distanceOfKind", "Infinity")):
    two = f"{name} = [{value}, {value}]"
    if view.count(two) != 1: sys.exit("mapview.js has changed: " + name)
    view = view.replace(two, f"{name} = [{value}, {value}, {value}]")
(target / "mapview.js").write_text(view)
