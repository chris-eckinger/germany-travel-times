#!/bin/bash
# New timetable files for a country that is built from several (countries/<country>-sources.json): puts them in, builds, checks, joins with its neighbours, packs.
#
#   ./update_country.sh <country> <folder with the new zip files> [options of prep/replace_sources.py] [-- <neighbour>=<package folder> ...]
#
#   ./update_country.sh hungary ~/portal --licence "terms of the portal, clause 32" --licence-url https://napportal.kozut.hu/ --from https://napportal.kozut.hu/ --cleared \
#       -- germany=data/packages/germany czechia=data/packages/czechia slovakia=data/packages/slovakia
#
# The neighbours' packages come from prep/published_package.py, or are those in country-data/.
#
# Everything is written below data/, which git ignores: the package in data/<country>-private/package, the joined countries in data/joined-<country>.
# Only sources marked cleared are built, those of older files included; the others are named and left out, so --cleared belongs to every file whose
# terms allow the use. Nothing is pushed or written to country-data/. Stops at the first step that fails. When it ends with "READY", read the reports it names, then publish as
# countries/README.md says. The first run also builds the tiles (needs openstreetmap.osm.pbf and kontur_population.gpkg in data/<country>/raw).
set -euo pipefail
cd "$(dirname "$0")"
country=$1; folder=$2; shift 2
options=(); neighbours=()
while [ $# -gt 0 ] && [ "$1" != -- ]; do options+=("$1"); shift; done
[ $# -eq 0 ] || shift
neighbours=("$@")
data=data/$country-private; reports=$data/reports; mkdir -p "$reports"
say() { echo "== $(date +%H:%M:%S) $*"; }

say "the new files"
# the whole report first, so that a wrong file stops the run before anything has changed
python3 -I prep/replace_sources.py "$country" "$folder" "${options[@]}" --write | tee "$reports/files.txt"

say "building"
python3 -I -c "
import json
left = [source['name'] for source in json.load(open('countries/$country-sources.json'))['sources'] if not source['cleared']]
print('left out, not cleared:', ', '.join(left) or 'none')"
rm -rf "data/${country:?}-private/package"
[ -e "data/$country/work/tiles/tiles.bin" ] || ./build_country_from_sources.sh "$country" private tiles > "$reports/tiles.txt" 2>&1 || { tail -15 "$reports/tiles.txt"; exit 1; }
# a place without any way out on our day from Monday to Thursday gets the nearest one with service; written into the source list
python3 -I checks/other_days.py "$country" "data/$country/raw/timetables" cleared --holidays "${HOLIDAYS:-}" --land "data/$country/work/land.geojson" --write > "$reports/other-days.txt"
grep -E "lines take|left as they are|^files that end|^coach lines" "$reports/other-days.txt"
./build_country_from_sources.sh "$country" private timetable walking > "$reports/build.txt" 2>&1 || { tail -15 "$reports/build.txt"; exit 1; }
grep -E "^large|^trips |sources, not cleared" "$reports/build.txt" || true

say "checking"
python3 -I checks/country_sources.py "$country" "$data/package" "data/$country/raw/timetables" > "$reports/sources.txt" 2>&1 & sources=$!
python3 -I checks/country_regions.py "$country" "$data/package" > "$reports/regions.txt" 2>&1 & regions=$!
wait $sources || { tail -5 "$reports/sources.txt"; exit 1; }
wait $regions || { tail -5 "$reports/regions.txt"; exit 1; }
tail -1 "$reports/sources.txt"; tail -1 "$reports/regions.txt"

if [ ${#neighbours[@]} -gt 0 ]; then
  say "joining"
  # a check that fails does not stop the run: some have to be judged by a person (a train that stands long at a border). Anything else does
  NEWS_OF=$country ./join_packages.sh "data/joined-$country" "$country=$data/package" "${neighbours[@]}" && joining=0 || joining=$?
  [ $joining -le 1 ] && [ -e "data/joined-$country/reports/lost.txt" ] || exit 1
fi
du -sh "$data/package"

if [ ${#neighbours[@]} -gt 0 ]; then
  say "the page, with a copy of the published site (docs/)"
  # hard links: the copy takes no space, and package_countries.py writes new files instead of changing old ones
  site=data/joined-${country:?}/site
  rm -rf "data/joined-${country:?}/site"; cp -al docs/ "$site"; rm -rf "data/joined-${country:?}/site/data/countries" "data/joined-${country:?}/site/countries.json"
  # with the neighbours given. Without Germany among them the country is shown as not connected, and compared with the native program
  together=$(python3 -I -c "import json; print(*json.load(open('data/joined-$country/countries.json'))['neighbours'])")
  (cd "data/joined-$country" && python3 -I package_countries.py $together) > "$reports/packaged.txt" 2>&1 || { tail -5 "$reports/packaged.txt"; exit 1; }
  # the native program only; engine/build.sh would also write the page's program again
  [ -x engine/build/list_results ] || { mkdir -p engine/build; ${CC:-clang} -O3 -o engine/build/list_results engine/list_results.c -lm; }
  (cd "data/joined-$country" && node checks/site/country_check.js "$country") > "$reports/page.txt" 2>&1 || { grep FAILED "$reports/page.txt"; exit 1; }
  tail -1 "$reports/page.txt"
fi
[ "${joining:-0}" = 0 ] || say "READY, BUT checks of the joining failed (marked FAILED above): look at them before publishing"
say "READY. To read: $reports/, data/joined-$country/reports/ (first of all link-*.txt, seams-*.txt, lost.txt)"
