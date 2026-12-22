#!/usr/bin/env bash
# Builds a country that stands alone: without Germany's files and without joining it to a neighbour. For countries whose
# timetable is put together from many files (countries/sources/<country>.json, prep/merge_feeds.py).
#
#   ./build_alone.sh <country> [tiles|merge|timetable|walking|pack] ...      without a step: all of them, in this order
#
# Needs in data/<country>/raw: files/<id>.zip (every file of countries/sources/<country>.json), openstreetmap.osm.pbf and
# kontur_population.gpkg. MERGE_OPTIONS="--cleared-only" leaves out every file whose licence is not confirmed.
set -euo pipefail
cd "$(dirname "$0")"
country=$1; shift
steps=${*:-tiles merge timetable walking pack}
data=data/$country; work=$data/work; outlines=$country=$work/land.geojson; sources=countries/sources/$country.json
setting() { python3 -I -c "import json; value=json.load(open('countries.json'))['neighbours']['$country']; print($1)"; }
mkdir -p "$work/tmp" "$data/raw"

for step in $steps; do
  echo "== $country: $step"
  case $step in
    tiles)
      [ -e "$work/walk_graph" ] || walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$(setting "value['outline_relation']")"
      python3 -I walking/make_tiles.py germany "$work/walk_graph" "$(setting "value['outline_relation']")" "$work/tiles_coarse.bin" "$work/land.geojson"
      : > "$work/no_tiles.bin"                                 # no first country whose tiles would have to be left out
      python3 -I walking/make_country_tiles.py "$work/tiles_coarse.bin" "$work/no_tiles.bin" "$data/raw/kontur_population.gpkg" 20 "$work/tiles" ;;
    merge)
      python3 -I prep/merge_feeds.py "$sources" "$data/raw/files" "$data/raw/timetable.zip" "$work/merge.json" "$work/land.geojson" ${MERGE_OPTIONS:-} ;;
    timetable)
      rm -rf "$work/feed.duckdb" "$work/feed"; mkdir -p "$work/feed"
      unzip -qo "$data/raw/timetable.zip" -d "$work/feed"
      python3 -I prep/load_feed.py "$work/feed" "$work/feed.duckdb" "$work/tmp" "$(date -r "$data/raw/timetable.zip" +%Y%m%d)"
      rm -r "$work/feed"
      python3 -I prep/prepare_country.py "$country" "$work/feed.duckdb"
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" $(setting "' '.join(f'{kind}={day}' for kind, day in value['days'].items())")
      python3 -I prep/build_stations.py "$work/feed.duckdb" "$work/tmp" "$data/built"
      python3 -I prep/build_change_times.py "$data/raw/timetable.zip" "$work/feed.duckdb" "$data/built/change-times.bin"
      for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$data/built" "$country" "$outlines" & done; wait ;;
    walking)
      python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$work/land.geojson" "$work/tiles" "$work/tiles_on_land" "$data/built/stations.raw.bin"
      python3 -I walking/make_station_input.py stations "$data/built/stations.raw.bin" "$work/stations.bin"
      rm -rf "$work/walk"
      walking/target/release/build_walking_tables "$work/walk_graph" "$work/tiles_on_land/tiles.bin" "$work/stations.bin" "$work/walk"
      python3 -I walking/pack_country_tables.py "$work/walk" "$work/tiles_on_land" "$(wc -l < "$data/built/station-ids.txt")" "$data/tiles" ;;
    pack)
      python3 -I pack_country_data.py "$country" ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
