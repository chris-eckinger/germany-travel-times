#!/bin/bash
# Builds a country that stands alone and whose timetable comes in several files (countries/<country>-sources.json).
# build_country.sh is the way for a country with one file, joined to Germany at once. countries/README.md explains both.
#
#   ./build_country_from_sources.sh <country> [tiles|timetable|walking] ...      without a step: all of them, in this order
#
# Needs in data/<country>/raw: timetables/<source>.zip, openstreetmap.osm.pbf and kontur_population.gpkg.
# CLEARED=1 leaves out every source whose licence is not cleared; the result then goes to data/<country>-cleared, never into country-data.
set -euo pipefail
cd "$(dirname "$0")"
country=$1; shift
steps=${*:-tiles timetable walking}
data=data/$country; work=$data/work; built=$data/built; output=country-data/$country; only=
if [ -n "${CLEARED:-}" ]; then only=cleared; work=data/$country-cleared/work; built=data/$country-cleared/built; output=data/$country-cleared/finished; fi
tiles=$data/work
relation=$(python3 -I -c "import json; print(json.load(open('countries.json'))['neighbours']['$country']['outline_relation'])")
days=$(python3 -I -c "import json; print(' '.join(f'{kind}={day}' for kind, day in json.load(open('countries.json'))['neighbours']['$country']['days'].items()))")
mkdir -p "$work/tmp" "$built" "$output/tiles"

for step in $steps; do
  echo "== $country: $step"
  case $step in
    tiles)
      [ -e "$tiles/walk_graph" ] || walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$tiles/walk_graph" "$relation"
      python3 -I walking/make_tiles.py germany "$tiles/walk_graph" "$relation" "$tiles/tiles_coarse.bin" "$tiles/land.geojson"
      : > "$tiles/no_tiles.bin"      # no other country's tiles are taken out: neighbours are compared when they are joined
      python3 -I walking/make_country_tiles.py "$tiles/tiles_coarse.bin" "$tiles/no_tiles.bin" "$data/raw/kontur_population.gpkg" 20 "$tiles/tiles" ;;
    timetable)
      python3 -I prep/load_sources.py "countries/$country-sources.json" "$data/raw/timetables" "$work/feed.duckdb" "$work/tmp" $only
      python3 -I prep/prepare_country.py "$country" "$work/feed.duckdb"
      python3 -I prep/load_sources.py flatten "$work/feed.duckdb"
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" $days
      python3 -I prep/build_stations.py "$work/feed.duckdb" "$work/tmp" "$built"
      for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$built"; done
      python3 -I prep/add_sources.py "countries/$country-sources.json" "$work/feed.duckdb" "$built" "$output" ;;
    walking)
      python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$tiles/walk_graph" "$tiles/land.geojson" "$tiles/tiles" "$work/tiles_on_land" "$built/stations.raw.bin"
      python3 -I walking/make_station_input.py stations "$built/stations.raw.bin" "$work/stations_input.bin"
      rm -rf "$work/walk"
      walking/target/release/build_walking_tables "$tiles/walk_graph" "$work/tiles_on_land/tiles.bin" "$work/stations_input.bin" "$work/walk"
      python3 -I walking/pack_country.py "$work/tiles_on_land" "$work/walk" "$built/stations.raw.bin" "$output/tiles"
      cp "$tiles/land.geojson" "$output/land.geojson" ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
du -sh "$output"; find "$output" -size +25M
