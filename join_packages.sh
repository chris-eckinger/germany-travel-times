#!/bin/bash
# Joins countries that were delivered finished (packages as in country-data/<country>) in a workspace of its own, without touching data/ or country-data/.
# For trying a join before publishing, and for countries whose data must not be pushed yet. Germany can be one of them.
#
#   ./join_packages.sh <workspace folder> <country>=<package folder> <country>=<package folder> ...
#
# The workspace gets the scripts, a countries.json whose "links" name only the countries given, and data/<country>/. build_country.sh then
# makes a link for every pair that countries.json names as neighbours. A link that a package brings along (link-<neighbour>/, with its link-relations and a
# built-for.json that fits the other package) is taken as it is. prep/published_package.py makes packages of the countries on the page. COUNTRIES=<file> uses another countries.json; link_groups.py the trains through three and more. The checks run at the end, and their
# reports stay in <workspace>/reports. Exit code 1 if a check fails, 2 if the joining itself does. NEWS_OF=<country>: trips that are there twice count only if it is one of the two. Run it again after any package has changed: only then the links fit.
set -euo pipefail
repository=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$1"; workspace=$(cd "$1" && pwd); shift
[ "$workspace" != "$repository" ]
declare -A package
settings=$(realpath "${COUNTRIES:-$repository/countries.json}")
for entry in "$@"; do package[${entry%%=*}]=$(cd "${entry#*=}" && pwd); done
cd "$workspace"
# copies, because these scripts look for data/ beside their own folder; links where that does not matter
rm -rf "${workspace:?}/prep" "${workspace:?}/checks"; mkdir checks; cp -rL "$repository/prep" prep; (cd "$repository/checks" && tar -c --exclude=screenshots .) | tar -x -C checks
for name in walking web engine countries build_country.sh package_countries.py; do ln -sfn "$repository/$name" "$name"; done
# the countries in the order of countries.json: the later one of a pair holds the link
ordered=$(python3 -I - "$settings" "${!package[@]}" <<'P'
import json, sys
listed, given = json.load(open(sys.argv[1])), sys.argv[2:]
missing = [name for name in given if name not in listed["neighbours"] and name != "germany"]
assert not missing, f"not in countries.json: {missing}"
every = listed["neighbours"]
kept = {name: value for name, value in every.items() if name in given}
for name, value in kept.items():        # a neighbour named at one of the two is one for both
    value["links"] = ["germany"] * ("germany" in given and "germany" in every[name].get("links", ["germany"])) + [other for other in kept if other != name and (other in every[name].get("links", []) or name in every[other].get("links", []))]
listed["neighbours"] = kept
json.dump(listed, open("countries.json", "w"), ensure_ascii=False, indent=1)
print(*["germany"] * ("germany" in given), *kept)
P
)
rm -rf "${workspace:?}/reports" "${workspace:?}/data/groups"; mkdir -p reports data/walking/work data/walking/germany data/built data/osm
# without Germany the scripts still ask for its outline; empty, its stations count as "in a country that is not among those given"
echo '{"type": "Feature", "properties": {}, "geometry": {"type": "MultiPolygon", "coordinates": []}}' > data/walking/work/germany_land.geojson
unpack() {      # one country; prints nothing, its report is reports/<country>-unpacked.txt
  local country=$1 from=$2 built=data/$1/built
  rm -rf "${workspace:?}/data/${country:?}"; mkdir -p "data/$country/work"
  [ "$country" != germany ] || { built=data/built/native; rm -rf "${workspace:?}/data/built/native"; }
  python3 -I prep/unpack_built.py "$from/built" "$built"
  python3 -I walking/unpack_country.py "$from" "data/$country/work"
  if [ "$country" = germany ]; then       # its files have places of their own
    ln -f "data/germany/work/land.geojson" data/walking/work/germany_land.geojson; ln -f data/germany/work/tiles_coarse.bin data/walking/work/tiles_germany.bin
    ln -sfn "$workspace/data/germany/work/walk/own" data/walking/germany/plain; ln -sfn "$workspace/data/germany/work/walk_graph" data/osm/walk_graph
  else mkdir -p "data/$country/tiles"; cp "$from"/tiles/* "data/$country/tiles/"
  fi
}
waiting=()
for country in $ordered; do unpack "$country" "${package[$country]}" > "reports/$country-unpacked.txt" 2>&1 & waiting+=("$country:$!"); done
for entry in "${waiting[@]}"; do wait "${entry#*:}" || { tail -5 "reports/${entry%%:*}-unpacked.txt"; exit 2; }; done
pairs=""
for country in $ordered; do
  [ "$country" != germany ] || continue
  partners=$(python3 -I - "$country" "${package[$country]}" $ordered <<'P'
# prints the neighbours to join anew; copies the links that are there already and fit
import hashlib, json, os, shutil, sys
sys.path.insert(0, "prep")
from container import content_hash
KINDS = ("weekday", "friday", "saturday", "sunday")
country, package, *ordered = sys.argv[1:]
links = json.load(open("countries.json"))["neighbours"][country]["links"]
new = []
for other in ordered[:ordered.index(country)]:
    if other not in links:
        continue
    state = {}
    for name in (other, country):
        built = "data/built/native" if name == "germany" else f"data/{name}/built"
        state[name] = {"stations": hashlib.sha256(open(f"{built}/stations.raw.bin", "rb").read()).hexdigest(), "days": {kind: content_hash(f"{built}/service-day-{kind}.bin") for kind in KINDS}}
    state["germany"] = {"stations": state.get("germany", {}).get("stations"), "days": {kind: f"data/service-day-{kind}.{value}.bin" for kind, value in state.get("germany", {"days": {}})["days"].items()}}
    folder = f"{package}/link-{other}"
    if os.path.exists(f"{folder}/built-for.json") and os.path.exists(f"{folder}/link-relations-weekday.json"):
        found = json.load(open(f"{folder}/built-for.json"))
        # as package_countries.py asks: packaging fills in change times, so a neighbour's stations file differs, but the timetables fix the numbers
        if found == state["germany"] if other == "germany" else all(found[name]["days"] == state[name]["days"] for name in (other, country)):
            shutil.copytree(folder, f"data/{country}/link-{other}")
            continue
        print(f"NOTE: the finished link {other}-{country} belongs to other files, joined anew", file=sys.stderr)
    new.append(other)
print(*new)
P
)
  [ -n "$partners" ] || continue
  echo "== $country with $partners"
  steps="joining walking"; [ ! -e data/built/native/stations.raw.bin ] || steps="$steps ticket"
  PARTNERS=$partners ./build_country.sh "$country" $steps > "reports/$country-build.txt" 2>&1 || { tail -20 "reports/$country-build.txt"; exit 2; }
  for other in $partners; do pairs="$pairs $other,$country"; done
done
failed=0
check() { name=$1; shift; if "$@" > "reports/$name.txt" 2>&1; then echo "ok      $name: $(tail -1 "reports/$name.txt" | cut -c1-200)"; else echo "FAILED  $name: $(tail -1 "reports/$name.txt" | cut -c1-200)"; failed=1; fi; }
if [ "$(wc -w <<< "$ordered")" -ge 3 ]; then python3 -I prep/link_groups.py data/groups $ordered > reports/groups.txt; tail -1 reports/groups.txt; fi
for pair in $pairs; do
  first=${pair%,*}; second=${pair#*,}
  cp "data/$second/link-$first/link-report.txt" "reports/link-$first-$second.txt"
  check "seams-$first-$second" python3 -I checks/countries_seams.py "$first" "$second" "$workspace/data"
  check "walks-$first-$second" python3 -I checks/countries_walks.py "$first" "$second"
done
check lost python3 -I checks/countries_lost.py $ordered
[ "$(wc -w <<< "$ordered")" -lt 2 ] || for kind in weekday friday saturday sunday; do
  env COUNTRY_DATA="$workspace/data" python3 -I checks/countries_doubles.py $kind $ordered > "reports/doubles-$kind.txt" 2>&1 && ended=0 || ended=$?
  others=$(grep -cE "^  (train|bus), " "reports/doubles-$kind.txt" || true)
  # those between the other countries are not news: Liberec - Szklarska Poreba is there twice as long as Poland is missing
  if [ $ended != 0 ] && [ -n "${NEWS_OF:-}" ] && [ "$others" -gt 0 ] && ! grep -E "^  (train|bus), " "reports/doubles-$kind.txt" | grep -q "$NEWS_OF"; then echo "ok      doubles-$kind: none with $NEWS_OF, $others between the others"
  elif [ $ended = 0 ]; then echo "ok      doubles-$kind: $(tail -1 "reports/doubles-$kind.txt")"
  else echo "FAILED  doubles-$kind: $(tail -1 "reports/doubles-$kind.txt" | cut -c1-200)"; failed=1; fi
done
exit $failed
