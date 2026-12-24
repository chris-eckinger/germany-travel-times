#!/bin/bash
# Builds France by itself, without any other country. countries/france.md says what each step does and why France needs its own.
#
#   ./build_france.sh [download|graph|tiles|timetable|days|walking|check|pack] ...      without a step: all of them, in this order
#
# VERSION=open|odbl|full says which timetables may be used: Licence Ouverte only, ODbL as well (the one that is published), or everything.
# Each version has its own folder data/france/<version>; "check" and "pack" work on it. "pack" refuses every version but the one named under "publication" in countries/france-sources.json.
#
# Needs in data/france/raw: openstreetmap.osm.pbf and kontur_population.gpkg (addresses in countries/france.md), about 45 GB of free disk
# and 15 GB of memory. Leaves the finished files in country-data/france. The graph stays in data/france/work for the joining.
set -euo pipefail
cd "$(dirname "$0")"
export EVEN_PACE=yes        # prep/wrong_places.py, rule 4: lists that count on by one or two minutes
data=data/france; work=$data/work; relation=2202162; version=${VERSION:-odbl}; own=$data/$version
mkdir -p "$own/work/tmp" "$work" "$data/raw/catalogue"

for step in ${*:-download graph tiles timetable days walking check pack}; do
  echo "== France: $step"
  case $step in
    download)    # about 560 files from the addresses in the national catalogue, one connection per site
      [ -e "$data/raw/catalogue/datasets.json" ] || curl -sSfL -A transit-map-data-prep/1.0 -o "$data/raw/catalogue/datasets.json" https://transport.data.gouv.fr/api/datasets
      python3 -I prep/france_download.py "$data/raw/catalogue/datasets.json" "$data/raw/feeds"
      # what did not come from its own address: the copies the national access point links on its pages
      python3 -I -c "import json; print(json.dumps([entry['resource'] for entry in json.load(open('$data/raw/feeds/index.json')) if entry['status'] != '200' and entry['kind'] != 'other']))" > "$data/raw/feeds/not-received.json"
      python3 -I prep/france_copies.py "$data/raw/feeds" "$data/raw/feeds/not-received.json" ;;
    graph)
      [ -e "$work/walk_graph" ] || walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" $relation ;;
    tiles)
      python3 -I walking/france_outline.py "$work/walk_graph" $relation "$work/tiles_coarse.bin" "$work/land.geojson" "$work/outline.geojson"
      : > "$work/none.bin"
      python3 -I walking/make_country_tiles.py "$work/tiles_coarse.bin" "$work/none.bin" "$data/raw/kontur_population.gpkg" 20 "$work/tiles" "$work/outline.geojson" ;;
    timetable)
      python3 -I prep/france_load.py "$data/raw/feeds" "$work/feeds"
      [ -e "$work/platforms.json" ] || python3 -I walking/france_platforms.py "$data/raw/openstreetmap.osm.pbf" "$work/platforms.json"
      python3 -I prep/france_merge.py "$work/feeds" "$data/raw/feeds/index.json" countries/france-sources.json "$own/work" "$own/timetable.zip" "$version" "$work/platforms.json"
      python3 -I prep/prepare_country.py france "$own/work/feed.duckdb" ;;
    days)        # all trips of a kind of day stand on one date in the joined timetable, whatever date their file gave
      EVEN_PACE=yes python3 -I prep/select_service_days.py "$own/work/feed.duckdb" "$own/work/tmp" weekday=20270107 friday=20270108 saturday=20270109 sunday=20270110
      # stations keep the numbers of the version before, so that walks still fit; without one they are numbered anew
      python3 -I prep/build_stations.py "$own/work/feed.duckdb" "$own/work/tmp" "$own/built" $([ ! -e "$own/built/station-ids.txt" ] || echo "$own/built/station-ids.txt")
      python3 -I prep/build_change_times.py "$own/timetable.zip" "$own/work/feed.duckdb" "$own/built/change-times.bin"
      python3 -I prep/set_change_times.py france "$own/work/feed.duckdb" "$own/built" "$own/built/change-times.bin"
      for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$own/work/feed.duckdb" "$own/work/tmp" $kind "$own/built" france "france=$work/land.geojson"; done
      python3 -I prep/invented_times.py "$own/built" "$own/built" countries/france-repairs.json
      # finished files beside the raw ones with the same marks: "final" for the walks; "pack" with the check-in of long ferries for the delivery
      rm -rf "$own/finished" "$own/pack" "$own/final"; mkdir -p "$own/finished"
      for file in "$own"/built/*; do case $file in *.raw.bin|*/hops-*|*/trip-ids-*) ;; *) cp "$file" "$own/finished/" ;; esac; done
      python3 -I prep/unpack_built.py "$own/finished" "$own/final"
      python3 -I prep/ship_check_in.py france "$own/finished" "$own/pack" ;;
    walking)
      python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$work/land.geojson" "$work/tiles" "$own/work/tiles_on_land" "$own/built/stations.raw.bin"
      python3 -I walking/make_station_input.py stations "$own/built/stations.raw.bin" "$own/work/own_stations.bin"
      rm -rf "$own/work/own" "$own/tiles"
      python3 -I walking/connect_stops.py "$work/walk_graph" "$own/work/own_stations.bin" "$work/land.geojson" "$own/work/connected_graph"
      walking/walks_by_line.sh "$own/final" "$own/work/connected_graph" "$own/work/tiles_on_land/tiles.bin" "$own/work/own" --tiles-per-part 400000 --island-component-nodes 10
      # stops that matter to a tile and that its list lacks (walking/README.md, "Missing stops")
      rm -rf "$own/work/missing"
      ROUNDS=10 WALK_OPTIONS="--island-component-nodes 10" walking/missing_stops.sh "$own/final" "$own/work/connected_graph" "$own/work/tiles_on_land/tiles.bin" "$own/work/own" "$own/work/tiles_on_land/population.bin" "$own/work/missing"
      python3 -I walking/france_waters.py "$work/walk_graph" $relation "$work/waters.geojson"
      python3 -I walking/pack_own_tables.py "$own/work/tiles_on_land" "$own/work/own" "$own/tiles" "$own/work/connected_graph" "$work/land.geojson" "$work/waters.geojson"
      python3 -I walking/add_timetable_walks.py "$own/tiles/footpaths.bin" "$own/final"
      python3 -I walking/harbour_walks.py "$own/tiles/footpaths.bin" "$own/pack" "$work/walk_graph" "$own/work/own_stations.bin"
      # EARLIER=<folder of the published version, with tiles/ and final/>: its walks that new stops pushed out come back
      [ -z "${EARLIER:-}" ] || python3 -I walking/keep_earlier_walks.py "$EARLIER/tiles" "$EARLIER/final/stations.bin" "$own/tiles" "$own/final/stations.bin" --network "$own/work/connected_graph" "$own/work/own_stations.bin" --island-component-nodes 10
      for part in north south; do [ -e "$work/border-strip-$part.bin" ] || python3 -I walking/border_strip.py pack "$work/walk_graph" "$work/land.geojson" "$work/border-strip-$part.bin" $part; done
      [ -e "$work/border-strip-ports.bin" ] || python3 -I walking/border_strip.py pack "$work/walk_graph" - "$work/border-strip-ports.bin" $(cat countries/france-ports.txt) ;;
    set)         # VERSION=paris only: Paris and Lyon as an additional set beside the published version, never joined with it
      [ "$version" = paris ] || { echo "the step set is for VERSION=paris"; exit 1; }
      france=$data/odbl
      python3 -I walking/make_station_input.py stations "$own/final/stations.raw.bin" "$own/work/own_stations.bin"
      python3 -I prep/france_set.py tiles "$own/work/own_stations.bin" "$france/final/stations.bin" "$france/tiles" "$france/work/tiles_on_land/tiles.bin" "$own/work/tiles.bin" "$own/work/numbers.npy"
      python3 -I walking/connect_stops.py "$work/walk_graph" "$own/work/own_stations.bin" "$work/land.geojson" "$own/work/connected_graph"
      rm -rf "$own/work/own"
      walking/walks_by_line.sh "$own/final" "$own/work/connected_graph" "$own/work/tiles.bin" "$own/work/own" --tiles-per-part 400000
      python3 -I prep/france_set.py finish "$own/final" "$own/work/own" "$own/work/numbers.npy" "$france/final/stations.bin" "$france/tiles" "$data/raw/feeds/index.json" country-data/france/set-paris-lyon
      python3 -I prep/france_set.py stops "$france/work/own_stations.bin" "$own/work/own_stations.bin" "$own/work/tiles.bin" "$own/work/cross"
      walking/target/release/build_walking_tables "$france/work/connected_graph" "$own/work/cross/tile.bin" "$own/work/cross/stations.bin" "$own/work/cross/out"
      python3 -I prep/france_set.py changes "$own/work/cross/out/station_footpaths.bin" "$france/final/stations.bin" country-data/france/set-paris-lyon ;;
    check)
      python3 -I prep/france_check.py "$data/raw/feeds" "$own/built" "$own/work" ;;
    pack)
      python3 -I prep/france_pack.py "$data" "$version" country-data/france countries/france.md ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
