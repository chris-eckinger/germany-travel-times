#!/bin/bash
# Adds the stops that tiles along a border lack, on either side, to a finished link (walking/README.md, "Missing stops"):
#
#   walking/missing_stops_link.sh <first built> <first tiles> <second built> <second tiles> <link folder> <walk folder> <walk graph folder> <empty work folder> [<land.geojson>,...]
#
# After link_walking.py finish and add_terminals.py, which build_country.sh does by itself. The countries' own walks must have had missing_stops.sh before.
# <built>, <tiles>  the packed files of a country: stations.bin, service-day-<kind>.bin; coarse-, split- and footpaths.bin
# <walk folder>  the work folder of link_walking.py, with joint_tiles.bin, joint_stations.bin, joint_codes.bin;  <walk graph folder>  that of the run "joint"
# <land.geojson>,...  the outlines of all land around, where a walk might lead over the sea. WALK_OPTIONS as in missing_stops.sh: those of the joint run. Settings as for missing_stops.sh: ROUNDS (5), PLACES (8), SEED (1), MINUTES (5), CHECK=1, ENGINE.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
built=$1; tiles=$2; second_built=$3; second_tiles=$4; link=$5; walk=$6; graph=$7; work=$8; lands=${9:-}
engine=${ENGINE:-$here/../engine}; rounds=${ROUNDS:-5}; places=${PLACES:-8}
if [ ! -s "$walk/joint_tiles.bin" ]; then echo "no tiles along this border"; exit 0; fi
mkdir -p "$work"
clang -O3 -msse4.1 -Wno-psabi -I"$engine" -o "$work/missing_stops" "$here/missing_stops.c" -lm
node --max-old-space-size=11000 "$here/missing_stops_link.mjs" "$built" "$tiles" "$second_built" "$second_tiles" "$link" "$work"
helper() { local mode=$1; shift; python3 -I "$here/missing_stops_link.py" "$mode" "$tiles" "$second_tiles" "$link" "$walk" "$work" "$@"; }
paths() { "$here/target/release/build_walking_tables" "$graph" "$work/asked_tiles.bin" "$walk/joint_stations.bin" "$work" "$1" ${WALK_OPTIONS:-} 2>&1 | tail -1; }
measure() { [ -z "${CHECK:-}" ] || PLACE_LIST=$work/places-check.bin "$work/missing_stops" "$work" "$work/tile_ways.bin" 12 1 5 2>/dev/null; }
helper prepare "$rounds" "$places" "${SEED:-1}"
paths --tile-ways
helper ways "$graph" ${lands:+"$lands"}
measure
for round in $(seq 1 "$rounds"); do
  PLACE_LIST=$work/places-$round.bin "$work/missing_stops" "$work" "$work/tile_ways.bin" "$places" 1 "${MINUTES:-5}" "$work/wanted.bin" 2>/dev/null | tail -1
  helper ask
  [ -s "$work/wanted.bin" ] || continue
  paths --wanted-walks
  helper add
done
measure
