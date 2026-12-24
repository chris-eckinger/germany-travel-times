#!/bin/bash
# The whole website from country-data/ in one command: Germany, every country of countries.json, all links, the trains through three countries and more.
#   ./package_all.sh <published site, e.g. docs> <new work folder>
# Order: links and sets checked -> groups made again -> Germany (package_germany.py) -> the other countries (package_countries.py, which puts the census in at the end) -> comparison.
# Before it, once all links are there: walking/keep_all_live_link_walks.sh.
# Everything is made in the work folder; country-data/, docs/ and data/ stay as they are. The result is <work folder>/site, and <work folder>/report.txt says what is new or missing.
# Stops at a link, set or group made for other files, at a published country without files, at a link of the published site that is missing here, and above 930 MB.
# WITHOUT_LINKS=1: go on although published links are missing (for a trial). Needs about 7 GB of disk for a while.
# The same country-data gives the same file names. Afterwards: the residents named in the report belong into residents/kontur/, unless a country's data may not be public.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); [ $# = 2 ] || { sed -n 2,10p "$0"; exit 2; }
published=$(cd "$1" && pwd); [ ! -e "$2" ] || { echo "$2 is there already"; exit 2; }
free=$(df -Pk "$(dirname "$2")" | awk 'NR==2{print int($4/1e6)}'); [ "$free" -ge 7 ] || { echo "only $free GB of disk are free"; exit 1; }
mkdir -p "$2"; work=$(cd "$2" && pwd); say() { echo "$(date -u +%T) $*"; }
cd "$here"
say "links and sets"
python3 -I checks/links_fit.py > "$work/links.txt" || { grep -v ": fits" "$work/links.txt"; exit 1; }
python3 -I - "$published" > "$work/report.txt" <<'P' || { cat "$work/report.txt"; exit 1; }
import json, os, sys
listed, live = json.load(open("countries.json"))["neighbours"], json.load(open(sys.argv[1] + "/countries.json"))
absent = [name for name in ("germany", *listed) if not os.path.exists(f"country-data/{name}/built/stations.bin")]
here = {(link.removeprefix("link-"), name) for name in listed if name not in absent for link in os.listdir(f"country-data/{name}") if link.startswith("link-")}
there = {tuple(link["countries"]) for link in live["links"]}
gone = [name for name in absent if name == "germany" or name in live["countries"]]
print("countries left out, without files here:", ", ".join(absent) or "none")
print("published countries without files here:", ", ".join(gone) or "none")
print("new countries:", ", ".join(name for name in listed if name not in live["countries"] and name not in absent) or "none")
print("new links:", ", ".join(" - ".join(pair) for pair in sorted(here - there)) or "none")
lacking = sorted(pair for pair in there if pair not in here and pair[::-1] not in here)
print("published links missing here:", ", ".join(" - ".join(pair) for pair in lacking) or "none")
unnamed = sorted((first, second) for first, second in here if first not in listed[second].get("links", []))
print("links countries.json does not name:", ", ".join(" - ".join(pair) for pair in unnamed) or "none")
sys.exit(bool(gone or unnamed or (lacking and not os.environ.get("WITHOUT_LINKS"))))
P
cat "$work/report.txt"
countries=$(python3 -I -c 'import json, os; print(*(name for name in json.load(open("countries.json"))["neighbours"] if os.path.exists(f"country-data/{name}/built/stations.bin")))')
# a workspace whose data/ is its own; the scripts find country-data/ beside themselves
mkdir -p "$work/space/data/built/native" "$work/space/data/walking/work"; cd "$work/space"
for name in prep walking web engine country-data countries countries.json package_countries.py package_site.py; do ln -s "$here/$name" "$name"; done
cp -r "$here/residents" residents
say "unpacking"
unpacked=$work/unpacked; mkdir -p "$unpacked/walking/work"
for country in germany $countries; do
  built=$unpacked/$country/built; [ "$country" != germany ] || built=$unpacked/built/native
  mkdir -p "$built" "$unpacked/$country/work"
  python3 -I prep/unpack_built.py "country-data/$country/built" "$built" > /dev/null
  python3 -I walking/unpack_country.py --outline "country-data/$country" "$unpacked/$country/work" > /dev/null
  for link in "$here/country-data/$country"/link-*; do [ ! -d "$link" ] || ln -s "$link" "$unpacked/$country/$(basename "$link")"; done
done
ln "$unpacked/germany/work/land.geojson" "$unpacked/walking/work/germany_land.geojson"; ln "$unpacked/germany/work/land.geojson" data/walking/work/germany_land.geojson
ln "$unpacked/built/native/stations.raw.bin" data/built/native/stations.raw.bin
say "groups"
COUNTRY_DATA=$unpacked python3 -I prep/link_groups.py data/groups germany $countries > "$work/groups.txt" 2>&1 || { tail -5 "$work/groups.txt"; exit 1; }
tail -1 "$work/groups.txt"; rm -rf "${work:?}/unpacked"
say "Germany"; python3 -I "$here/package_germany.py" "$published" "$work/site"
say "countries"; python3 -I package_countries.py --site-folder "$work/site" $countries > "$work/countries.txt" 2>&1 || { tail -5 "$work/countries.txt"; exit 1; }
grep "NOTE\|holds\|NOT ALL\|site is now" "$work/countries.txt" || true
say "comparison"
python3 -I - "$published" "$work/site" "$here" "$work/space" <<'P' | tee -a "$work/report.txt"
import filecmp, glob, json, os, sys
before, after, repository, space = sys.argv[1:]
old, new = (json.load(open(f"{folder}/countries.json")) for folder in (before, after))
set_names = lambda site: [{"countries": [entry["country"], entry["key"]]} for entry in site.get("sets", [])]
for title, now, was in (("links", new["links"], old["links"]), ("groups", new["groups"], old["groups"]), ("sets", set_names(new), set_names(old))):
    now, was = ({tuple(entry["countries"]) for entry in entries} for entries in (now, was))
    print(f"{title}: {len(now)} (published {len(was)})" + "".join(f"; {word}: " + ", ".join(" - ".join(names) for names in sorted(found)) for word, found in (("new", now - was), ("gone", was - now)) if found))
for kind in ("weekday", "friday", "saturday", "sunday"):
    count = lambda site: sum(entry["days"][kind]["trips"] for entry in site["countries"].values())
    print(f"{kind}: {count(new):,} trips outside Germany (published {count(old):,})")
files = [path for path in glob.glob(f"{after}/**", recursive=True) if os.path.isfile(path)]
total, largest = sum(map(os.path.getsize, files)), max(map(os.path.getsize, files))
print(f"site: {len(files):,} files, {total / 1e6:.1f} MB, largest file {largest / 1e6:.1f} MB")
changed = [os.path.basename(path) for path in sorted(glob.glob(f"{space}/residents/kontur/*")) if not os.path.exists(f"{repository}/residents/kontur/{os.path.basename(path)}") or not filecmp.cmp(path, f"{repository}/residents/kontur/{os.path.basename(path)}", False)]
print("residents to take over from space/residents/kontur:", ", ".join(changed) or "none")
if total > 930_000_000 or largest > 25_000_000:
    sys.exit("STOPPED: too large")
P
say "done: $work/site"
