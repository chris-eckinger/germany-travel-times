#!/bin/bash
# Adds the stops that tiles lack to the walks of one country (walking/README.md, "Missing stops"), in one command:
#
#   walking/missing_stops.sh <built folder> <walk graph folder> <tiles.bin> <plain tables> <population.bin> <empty work folder>
#
# After walks_by_line.sh or build_walking_tables, before pack_own_tables.py, link_walking.py finish or package_tables.py. The tables are changed in place.
# <plain tables>  what build_walking_tables wrote, with own_stations.bin beside the folder (else name it: STATIONS=<file>);  the first three as for walks_by_line.sh
# <population.bin>  residents per tile (u32), in the order of tiles.bin
# ROUNDS (5; sparse countries: 10) rounds of PLACES (8) random places each; SEED (1). MINUTES (5): how much too slow a tile has to be. CHECK=1 also measures before and after,
# on places that choose nothing. ENGINE: folder of the engine (default: engine/ beside walking/), which needs page_engine.c.
# WALK_OPTIONS: the options of the run that made the tables which decide where a tile or stop joins the paths (--island-component-nodes 10). Without them the tiles
# of small islands were joined to the mainland here, and got walks that do not exist; so it stops when a tile joins the paths elsewhere than in the tables.
# Germany: 2 minutes a round. Run it once per build: build anew first when the timetable or the paths change.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
built=$1; graph=$2; tiles=$3; tables=$4; population=$5; work=$6
engine=${ENGINE:-$here/../engine}; stations=${STATIONS:-$(dirname "$tables")/own_stations.bin}; seed=${SEED:-1}
[ -e "$engine/page_engine.c" ] || { echo "STOPPED: no page_engine.c in $engine"; exit 1; }
if grep -q '"missing_stops_added"' "$tables/summary.json"; then echo "STOPPED: these tables have the missing stops already. Build them anew first."; exit 1; fi
if [ ! -e "$here/target/release/station_lines" ] || [ -n "$(find "$here/src" "$here/Cargo.toml" -newer "$here/target/release/station_lines")" ]; then
  (cd "$here" && cargo build --release && touch target/release/station_lines target/release/build_walking_tables)
fi
mkdir -p "$work"
clang -O3 -msse4.1 -Wno-psabi -I"$engine" -o "$work/missing_stops" "$here/missing_stops.c" -lm
python3 -I "$here/missing_stops.py" prepare "$built" "$tables" "$population" "$work"
paths() { "$here/target/release/build_walking_tables" "$graph" "$tiles" "$stations" "$work" "$1" ${WALK_OPTIONS:-} 2>&1 | tail -1; }
measure() { [ -z "${CHECK:-}" ] || "$work/missing_stops" "$work" "$work/tile_ways.bin" 12 $((seed + 1000000)) 5 2>/dev/null; }
paths --tile-ways
if [ -e "$tables/tile_nodes.bin" ] && ! cmp -s "$tables/tile_nodes.bin" "$work/tile_nodes.bin"; then
  echo "STOPPED: tiles join the paths elsewhere than in $tables. Name the options of that run: WALK_OPTIONS=\"--island-component-nodes 10\""; exit 1
fi
measure
for round in $(seq 1 "${ROUNDS:-5}"); do
  "$work/missing_stops" "$work" "$work/tile_ways.bin" "${PLACES:-8}" $((seed * 1000 + round)) "${MINUTES:-5}" "$work/wanted.bin" 2>/dev/null | tail -1
  paths --wanted-walks
  python3 -I "$here/missing_stops.py" add "$tables" "$work"
done
measure
python3 -I "$here/check_tables.py" "$tables" "$stations"
