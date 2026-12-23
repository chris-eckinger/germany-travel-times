"""Puts the finished files of France into the repository and writes the list of sources into the notes.

  python3 -I prep/france_pack.py <data/france> <version> <output folder> <countries/france.md>

<output> gets the layout of countries/BRIEF.md: built, tiles, land.geojson, border-strip-*.bin and the joined timetable.zip.
Only the version named under "publication" in countries/france-sources.json may go into the repository. The others can be packed
inside <data/france>, with a copy of the notes.
The list of sources names the files of the full version, with their trips in it, and says which of them the published version holds.
"""
import glob
import gzip
import json
import os
import shutil
import sys

data, version, output, notes = sys.argv[1:5]
LARGEST, KINDS = 90_000_000, ["weekday", "friday", "saturday", "sunday"]
LICENCES = {"lov2": "Licence Ouverte 2.0", "fr-lo": "Licence Ouverte", "odc-odbl": "ODbL 1.0", "mobility-licence": "Licence Mobilités", "notspecified": "not named in the catalogue"}
own = f"{data}/{version}"
published_version = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "countries", "france-sources.json"), encoding="utf-8"))["publication"]["published"]
if (version != published_version or version == "full") and not os.path.realpath(output).startswith(os.path.realpath(data) + os.sep):
    sys.exit(f"only the version {published_version} may be published; the others can be packed inside the data folder, which git ignores")
report = json.load(open(f"{own}/work/sources.json", encoding="utf-8"))
allowed = {"open": {"lov2", "fr-lo"}, "odbl": {"lov2", "fr-lo", "odc-odbl"}, "full": {entry["licence"] for entry in report["files"]}}[version]
assert report["version"] == version and all(entry["licence"] in allowed for entry in report["files"])
cleared = {entry["file"] for entry in report["files"]}
for kind in KINDS:                                                    # once more from the finished files: which file every trip came from
    with gzip.open(f"{own}/pack/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as rows:
        next(rows)
        assert {row.split(":", 1)[0] for row in rows} <= cleared
for path in glob.glob(f"{output}/*"):                                 # an additional set (prep/france_set.py) stays; its set.json says for which tiles it was built
    if not os.path.basename(path).startswith("set-"):
        shutil.rmtree(path) if os.path.isdir(path) else os.remove(path)
for folder in ("built", "tiles"):
    os.makedirs(f"{output}/{folder}")
for name in ("stations.bin", "change-times.bin", *(f"service-day-{kind}.bin" for kind in KINDS), *(f"trip-facts-{kind}.tsv.gz" for kind in KINDS)):
    shutil.copy(f"{own}/pack/{name}", f"{output}/built/")
if os.path.exists(f"{own}/pack/ship-check-in.json"):                  # says that prep/ship_check_in.py has run: never twice
    shutil.copy(f"{own}/pack/ship-check-in.json", f"{output}/built/")
for path in glob.glob(f"{own}/tiles/*"):
    shutil.copy(path, f"{output}/tiles/")
if version == "full":                                                 # Paris stands beside the rest (prep/france_paris_apart.py); one file would be over 90 MB
    shutil.copy(f"{own}/apart/rest.zip", f"{output}/timetable.zip")
    shutil.copy(f"{own}/apart/paris.zip", f"{output}/timetable-paris.zip")
else:
    shutil.copy(f"{own}/timetable.zip", output)
for name in ("border-strip-north.bin", "border-strip-south.bin", "border-strip-ports.bin"):          # one file would be over 90 MB
    shutil.copy(f"{data}/work/{name}", output)
land = json.load(open(f"{data}/work/land.geojson"))
rounded = lambda value: [rounded(part) for part in value] if isinstance(value[0], (list, tuple)) else [round(value[0], 5), round(value[1], 5)]
land["geometry"]["coordinates"] = rounded(land["geometry"]["coordinates"])
json.dump(land, open(f"{output}/land.geojson", "w"), separators=(",", ":"))

full = json.load(open(f"{data}/full/work/sources.json", encoding="utf-8"))
clean = lambda text: " ".join((text or "").replace("|", "/").split())
lines = ["| File | Network | Publisher | Licence | Updated | Mon–Thu | Fri | Sat | Sun | Dates other than 7–10 Jan | Published version, Mon–Thu |", "|---|---|---|---|---|---|---|---|---|---|---|"]
published = {entry["file"]: entry["used"]["weekday"] for entry in report["files"]}
used = [entry for entry in full["files"] if any(entry["used"].values())]
in_full = {entry["file"] for entry in used}
used += [dict(entry, used=dict.fromkeys(KINDS, 0)) for entry in report["files"] if any(entry["used"].values()) and entry["file"] not in in_full]      # these have to be named too
for entry in used:
    other = [f"{kind} {date[6:]}.{date[4:6]}." for (kind, date), main in zip(entry["dates"].items(), KINDS) if date not in ("20270107", "20270108", "20270109", "20270110")]
    lines.append(f"| {entry['file']} | [{clean(entry['dataset_title'])}]({entry['page']}) | {clean(entry['publisher'])} | {LICENCES.get(entry['licence'], entry['licence'])} | {(entry['updated'] or '')[:10]} | " + " | ".join(f"{entry['used'][kind]:,}" for kind in KINDS) + f" | {', '.join(other)} | {published.get(entry['file'], '–')} |")
left_out = {**{number: entry for number, entry in report["left_out"].items() if number not in in_full and not entry["reason"].startswith("licence ")}, **full["left_out"]}
left_out = {number: entry for number, entry in left_out.items() if number not in published}      # since then in use
gone = ["| File | Network | Area | Why |", "|---|---|---|---|"] + [f"| {number} | [{clean(entry['dataset_title'])}]({entry['page']}) | {clean(', '.join(entry['area'] or []))[:80]} | {entry['reason']} |" for number, entry in left_out.items() if entry["page"]]
missing = [entry for entry in json.load(open(f"{data}/raw/feeds/index.json")) if not os.path.exists(f"{data}/raw/feeds/{entry['resource']}/feed.zip")]
lacking = ["| File | Network | Area |", "|---|---|---|"] + [f"| {entry['resource']} | [{clean(entry['dataset_title'])}]({entry['page']}) | {clean(', '.join(entry['area'] or []))[:80]} |" for entry in missing]
text = open(notes, encoding="utf-8").read()
for name, table in (("sources", lines), ("left out", gone), ("missing", lacking)):
    start, end = f"<!-- {name}: written by prep/france_pack.py -->", f"<!-- end of {name} -->"
    before, rest = text.split(start)
    text = before + start + "\n" + "\n".join(table) + "\n" + end + rest.split(end)[1]
open(notes, "w", encoding="utf-8").write(text)
total = 0
for path in sorted(glob.glob(f"{output}/**/*", recursive=True)):
    if os.path.isfile(path):
        size = os.path.getsize(path)
        assert size <= LARGEST, path
        total += size
        print(f"{size:>12,}  {path}")
print(f"{total / 1e6:.1f} MB; {len(used)} files used, {len(left_out)} left out, {len(missing)} not received")
