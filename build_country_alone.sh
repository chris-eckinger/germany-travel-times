#!/bin/bash
# Builds one country standing alone, without Germany's files and without any joining (countries/README.md). The joining comes later.
#
#   ./build_country_alone.sh <country> [tiles|timetable|walking|facts] ...      without a step: all of them, in this order
#
# Needs in data/<country>/raw: timetable.zip, openstreetmap.osm.pbf and kontur_population.gpkg, and `(cd walking && cargo build --release)`.
set -euo pipefail
cd "$(dirname "$0")"
country=$1; shift
steps=${*:-tiles timetable walking facts}
data=data/$country; work=$data/work
setting() { python3 -I -c "import json,sys; value=json.load(open('countries.json'))['neighbours']['$country']; print($1)"; }
mkdir -p "$work/tmp" "$data/built"

for step in $steps; do
  echo "== $country: $step"
  case $step in
    tiles)
      [ -e "$work/walk_graph" ] || walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$(setting "value['outline_relation']")"
      python3 -I walking/make_tiles.py germany "$work/walk_graph" "$(setting "value['outline_relation']")" "$work/tiles_coarse.bin" "$work/land.geojson" "$work/land.geojson.outline" "$(setting "value.get('outline_box', '')")"
      : > "$work/no_tiles.bin"         # no neighbour whose tiles would have to be left out
      python3 -I walking/make_country_tiles.py "$work/tiles_coarse.bin" "$work/no_tiles.bin" "$data/raw/kontur_population.gpkg" 20 "$work/tiles" "$work/land.geojson.outline" ;;
    timetable)
      if [ ! -e "$work/feed.duckdb" ]; then
        mkdir -p "$data/raw/feed"; unzip -qo "$data/raw/timetable.zip" -x shapes.txt -d "$data/raw/feed" || [ $? -le 1 ] || [ $? -eq 11 ]
        python3 -I prep/load_feed.py "$data/raw/feed" "$work/feed.duckdb" "$work/tmp" "$(date -r "$data/raw/timetable.zip" +%Y%m%d)"
        python3 -I prep/prepare_country.py "$country" "$work/feed.duckdb"
      fi
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" $(setting "' '.join(f'{kind}={day}' for kind, day in value['days'].items())")
      python3 -I prep/tidy_service_days.py "$country" "$work/feed.duckdb"
      python3 -I prep/build_stations.py "$work/feed.duckdb" "$work/tmp" "$data/built"
      python3 -I prep/build_change_times.py "$data/raw/timetable.zip" "$work/feed.duckdb" "$data/built/change-times.bin"
      python3 -I prep/set_change_times.py "$country" "$work/feed.duckdb" "$data/built" "$data/built/change-times.bin"
      for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$data/built" "$country" "$country=$work/land.geojson"; done ;;
    walking)
      python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$work/land.geojson" "$work/tiles" "$work/tiles_on_land" "$data/built/stations.raw.bin"
      python3 -I walking/make_station_input.py stations "$data/built/stations.raw.bin" "$work/own_stations.bin"
      rm -rf "$work/own"
      python3 -I walking/connect_stops.py "$work/walk_graph" "$work/own_stations.bin" "$work/land.geojson" "$work/connected_graph"
      walking/target/release/build_walking_tables "$work/connected_graph" "$work/tiles_on_land/tiles.bin" "$work/own_stations.bin" "$work/own" --tiles-per-part 400000 $(setting "value.get('walking_options', '')")
      python3 -I walking/pack_own_tables.py "$work/tiles_on_land" "$work/own" "$data/tiles" "$work/connected_graph" "$work/land.geojson" "$work/land.geojson.outline" ;;
    facts)       # country-data/<country>: what countries/BRIEF.md asks for
      python3 -I walking/border_strip.py pack "$work/walk_graph" "$work/land.geojson" "$work/border-strip.bin" $(setting "' '.join(value.get('ferry_ports_abroad', []))")
      python3 -I prep/shorten_timetable.py "$country" "$work/feed.duckdb" "$data/raw/timetable.zip" "$work/timetable.zip"
      python3 -I prep/export_country.py "$country" ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
