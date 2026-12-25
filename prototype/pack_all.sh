#!/bin/bash
# Everything between a site with new timetables and the packed page, in the one order that works. Takes about two minutes and 9 GB of memory.
#     prototype/pack_all.sh <site folder> <new folder for the region files> <new folder for the packed page>
# <site folder>: docs/ of the state with the new timetables, with regions.json in it (and regions-set-<key>.json for every additional set).
# START_MAP=<start-map.bin>: the averages behind the start map (trials/start-map on claude/research-regions); without it the page has none.
# Afterwards the packed page goes to docs/trial of a commit, and prototype/update_page.sh takes it from there.
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd); site=$(cd "$1" && pwd); regions=$2; packed=$3
for one in "$regions" "$packed"; do [ ! -e "$one" ] || { echo "$one is there already"; exit 1; }; done
[ -f "$site/regions.json" ] || { echo "The site has no regions.json: cut the timetables into regions first (prototype/always-on)"; exit 1; }
grep -q '"useless_walks_left_out"' "$site/manifest.json" || { echo "The walks that can never be of use are still in the site; visitors would load a third more. First: trials/useless-walks/thin_site.sh <site folder> <empty work folder>"; exit 1; }
python3 -c "import deflate" 2>/dev/null || { echo "The Python package deflate (libdeflate) is missing: pip install deflate"; exit 1; }
node --max-old-space-size=9000 "$here/prototype/build_regions.mjs" "$site" "$regions"                       # the tiles, named by their content
for key in $(python3 -Ic 'import json, sys; print(*(one["key"] for one in json.load(open(sys.argv[1])).get("sets", [])))' "$site/countries.json"); do
  node --max-old-space-size=9000 "$here/prototype/build_set_regions.mjs" "$site" "$regions" "$regions" "$key"      # the walks to its stops: needs index.json of the step before
done
node "$here/prototype/split_shapes.mjs" "$regions"                                                           # which tiles there are, one file per large area
node --max-old-space-size=9000 "$here/prototype/residents_around.mjs" "$regions" "$site/vendor/h3-js.umd.js"      # for the filter "Residents nearby"
[ ! -d "$here/trials/nearest-city" ] || node --max-old-space-size=9000 "$here/prototype/near_city_files.mjs" "$regions" "$here/trials/nearest-city"      # the filter "Time to a city": its minutes fit only the tiles they were made for
node "$here/prototype/names_by_region.mjs" "$site" "$regions" "$here/web"                                    # the names of the stops, one file per region
node --max-old-space-size=9000 "$here/prototype/town_tiles.mjs" "$regions" "$site/vendor/h3-js.umd.js" "$here/web/alltowns.json"      # the tiles of the towns, for the list of towns: needs the files of the sets and of the filters
[ -z "${START_MAP:-}" ] || python3 -I "$here/prototype/add_start_map.py" "$START_MAP" "$regions"                      # worked out for exactly these regions, else it refuses
python3 "$here/prototype/pack_trial.py" "$site" "$regions" "$packed" --other-days                            # also writes trains*.json for the station search
python3 "$here/prototype/repack.py" "$packed"                                                                 # the same content in fewer bytes: last, so that all marks stay
node "$here/checks/station_order.mjs" "$packed" "$packed" "$here/web" | tail -1
node "$here/checks/sets_are_in.mjs" "$packed"                                                                  # Paris and Lyon must never vanish without a word
