#!/bin/bash
# Joins countries that were delivered finished (packages as in country-data/<country>) in a workspace of its own, without touching data/ or country-data/.
# For trying a join before publishing, and for countries whose data must not be pushed yet. Germany is not needed.
#
#   ./join_packages.sh <workspace folder> <country>=<package folder> <country>=<package folder> ...
#
# The workspace gets the scripts, a countries.json whose "links" name only the countries given, and data/<country>/. build_country.sh then
# makes a link for every pair that countries.json names as neighbours; link_groups.py the trains through three and more. The checks run at the end, and their
# reports stay in <workspace>/reports. Exit code 1 if a check fails. Run it again after any package has changed: only then the links fit.
set -euo pipefail
repository=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$1"; workspace=$(cd "$1" && pwd); shift
[ "$workspace" != "$repository" ]
declare -A package
for entry in "$@"; do package[${entry%%=*}]=$(cd "${entry#*=}" && pwd); done
cd "$workspace"
# copies, because these scripts look for data/ beside their own folder; links where that does not matter
rm -rf "${workspace:?}/prep" "${workspace:?}/checks"; mkdir checks; cp -rL "$repository/prep" prep; (cd "$repository/checks" && tar -c --exclude=screenshots .) | tar -x -C checks
for name in walking web engine build_country.sh package_countries.py; do ln -sfn "$repository/$name" "$name"; done
# the countries in the order of countries.json: the later one of a pair holds the link
ordered=$(python3 -I - "$repository/countries.json" "${!package[@]}" <<'P'
import json, sys
listed, given = json.load(open(sys.argv[1])), sys.argv[2:]
missing = [name for name in given if name not in listed["neighbours"]]
assert not missing, f"not in countries.json: {missing}"
every = listed["neighbours"]
kept = {name: value for name, value in every.items() if name in given}
for name, value in kept.items():        # a neighbour named at one of the two is one for both
    value["links"] = [other for other in kept if other != name and (other in every[name].get("links", []) or name in every[other].get("links", []))]
listed["neighbours"] = kept
json.dump(listed, open("countries.json", "w"), ensure_ascii=False, indent=1)
print(*kept)
P
)
mkdir -p reports data/walking/work
# the scripts always ask for Germany's outline; empty, its stations count as "in a country that is not among those given"
echo '{"type": "Feature", "properties": {}, "geometry": {"type": "MultiPolygon", "coordinates": []}}' > data/walking/work/germany_land.geojson
rm -rf "${workspace:?}/data/groups"
for country in $ordered; do
  from=${package[$country]}
  rm -rf "${workspace:?}/data/${country:?}"; mkdir -p "data/$country/work"
  python3 -I prep/unpack_built.py "$from/built" "data/$country/built" > "reports/$country-unpacked.txt"
  if [ -e "$from/land.geojson" ]; then cp "$from/land.geojson" "data/$country/work/land.geojson"; else gunzip -c "$from/land.geojson.gz" > "data/$country/work/land.geojson"; fi
  python3 -I walking/unpack_country.py "$from" "data/$country/work" >> "reports/$country-unpacked.txt"
  mkdir -p "data/$country/tiles"; cp "$from"/tiles/* "data/$country/tiles/"
  # link_countries.py opens the country's database but reads the lines from trip-facts-<kind>.tsv.gz
  python3 -I -c "import duckdb, sys; duckdb.connect(sys.argv[1])" "data/$country/work/feed.duckdb"
done
pairs=""
for country in $ordered; do
  partners=$(python3 -I -c "
import json
every = json.load(open('countries.json'))['neighbours']; names = list(every)
print(*[name for name in names[:names.index('$country')] if name in every['$country']['links']])")
  [ -n "$partners" ] || continue
  echo "== $country with $partners"
  ./build_country.sh "$country" joining walking > "reports/$country-build.txt" 2>&1 || { tail -20 "reports/$country-build.txt"; exit 1; }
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
[ "$(wc -w <<< "$ordered")" -lt 2 ] || for kind in weekday friday saturday sunday; do check "doubles-$kind" env COUNTRY_DATA="$workspace/data" python3 -I checks/countries_doubles.py $kind $ordered; done
exit $failed
