#!/bin/bash
# Builds France by itself, without any other country. countries/france.md says what each step does and why France needs its own.
#
#   ./build_france.sh [download|graph|tiles|timetable|days|walking|pack|check] ...      without a step: all of them, in this order
#
# Needs in data/france/raw: openstreetmap.osm.pbf and kontur_population.gpkg (addresses in countries/france.md), about 45 GB of free disk
# and 15 GB of memory. Leaves the finished files in country-data/france. The graph stays in data/france/work for the joining.
set -euo pipefail
cd "$(dirname "$0")"
data=data/france; work=$data/work; relation=2202162
mkdir -p "$work/tmp" "$data/raw/catalogue"

for step in ${*:-download graph tiles timetable days walking pack check}; do
  echo "== France: $step"
  case $step in
    download)    # about 560 files from the addresses in the national catalogue, one connection per site
      [ -e "$data/raw/catalogue/datasets.json" ] || curl -sSfL -A transit-map-data-prep/1.0 -o "$data/raw/catalogue/datasets.json" https://transport.data.gouv.fr/api/datasets
      python3 -I prep/france_download.py "$data/raw/catalogue/datasets.json" "$data/raw/feeds" ;;
    graph)
      [ -e "$work/walk_graph" ] || walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" $relation ;;
    tiles)
      python3 -I walking/france_outline.py "$work/walk_graph" $relation "$work/tiles_coarse.bin" "$work/land.geojson"
      : > "$work/none.bin"
      python3 -I walking/make_country_tiles.py "$work/tiles_coarse.bin" "$work/none.bin" "$data/raw/kontur_population.gpkg" 20 "$work/tiles" ;;
    timetable)
      python3 -I prep/france_load.py "$data/raw/feeds" "$work/feeds"
      python3 -I prep/france_merge.py "$work/feeds" "$data/raw/feeds/index.json" countries/france-sources.json "$work/land.geojson" "$work" "$data/raw/timetable.zip"
      python3 -I prep/prepare_country.py france "$work/feed.duckdb" ;;
    days)
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" weekday=20270107 friday=20270108 saturday=20270109 sunday=20270110
      python3 -I prep/build_stations.py "$work/feed.duckdb" "$work/tmp" "$data/built"
      python3 -I prep/build_change_times.py "$data/raw/timetable.zip" "$work/feed.duckdb" "$data/built/change-times.bin"
      for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$data/built" france "france=$work/land.geojson"; done ;;
    walking)
      python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$work/land.geojson" "$work/tiles" "$work/tiles_on_land" "$data/built/stations.raw.bin"
      python3 -I walking/pack_country.py prepare "$data/built/stations.raw.bin" "$work/own_stations.bin"
      rm -rf "$work/walk"
      walking/target/release/build_walking_tables "$work/walk_graph" "$work/tiles_on_land/tiles.bin" "$work/own_stations.bin" "$work/walk"
      python3 -I walking/pack_country.py finish "$work/tiles_on_land" "$work/walk" "$data/tiles" ;;
    pack)
      python3 -I prep/france_pack.py "$data" country-data/france countries/france.md ;;
    check)
      python3 -I prep/france_check.py "$data/raw/feeds" "$data/built" "$work" ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
