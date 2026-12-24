#!/bin/bash
# Builds a country that stands alone: from more than one timetable file, without Germany's data and without joining it to a neighbour.
#
#   ./build_country_alone.sh <country> [tiles|merge|timetable|walking|deliver] ...      without a step: all of them, in this order
#
# Needs in data/<country>/raw: the timetable files of countries/<country>-sources.json, openstreetmap.osm.pbf and
# kontur_population.gpkg; and data/outlines/germany.geojson (outline of relation 51477, for the ticket rule only).
# For mountains also heights/ (Copernicus GLO-30 tiles, .tif). outline_relation may name several: "51701+1155955".
# build_country.sh does the joining later; from country-data/<country> it gets timetable.zip.
set -euo pipefail
cd "$(dirname "$0")"
country=$1; shift
steps=${*:-tiles merge timetable walking deliver}
data=data/$country; work=$data/work; outlines=germany=data/outlines/germany.geojson,$country=$work/land.geojson
setting() { python3 -I -c "import json,sys; value=json.load(open('countries.json'))['neighbours']['$country']; print($1)"; }
mkdir -p "$work/tmp" "$data/raw"
kinds="weekday friday saturday sunday"

for step in $steps; do
  echo "== $country: $step"
  case $step in
    tiles)
      [ -e "$work/walk_graph/graph.json" ] || walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" $(setting "str(value['outline_relation']).replace('+', ' ')")
      # mountains: with height tiles in raw/heights, steep ways are made slower
      if [ -d "$data/raw/heights" ]; then python3 -I walking/add_slopes.py "$work/walk_graph" "$data/raw/heights"; fi
      # Switzerland: residents per 100 m from its statistics office, for the fine tiles
      if [ -e "$data/raw/residents_100m.csv" ]; then python3 -I walking/swiss_residents.py "$data/raw/residents_100m.csv" "$data/raw/kontur_LI.gpkg" "$data/raw/kontur_population.gpkg"; fi
      python3 -I walking/make_tiles.py germany "$work/walk_graph" "$(setting "value['outline_relation']")" "$work/tiles_coarse.bin" "$work/land.geojson"
      # tiles on a shared river belong to the country that stands first in countries.json; those that are not built here are not known
      : > "$work/no_tiles.bin"; before=$work/no_tiles.bin
      [ ! -e data/walking/work/tiles_germany.bin ] || before=$before,data/walking/work/tiles_germany.bin
      for other in $(python3 -I -c "import json; names=list(json.load(open('countries.json'))['neighbours']); print(*names[:names.index('$country')])"); do
        [ ! -e "data/$other/work/tiles_coarse.bin" ] || before=$before,data/$other/work/tiles_coarse.bin
      done
      python3 -I walking/make_country_tiles.py "$work/tiles_coarse.bin" "$before" "$data/raw/kontur_population.gpkg" 20 "$work/tiles" ;;
    merge)
      python3 -I prep/merge_feeds.py "countries/$country-sources.json" "$data/raw" "$(setting "','.join(f'{kind}={day}' for kind, day in value['days'].items())")" "$data/raw/timetable.zip" "$work/merge.json" ;;
    timetable)
      rm -rf "$work/feed.duckdb" "$data/raw/feed"; mkdir -p "$data/raw/feed" "$data/built"
      unzip -qo "$data/raw/timetable.zip" -d "$data/raw/feed"
      python3 -I prep/load_feed.py "$data/raw/feed" "$work/feed.duckdb" "$work" "$(date -r "$data/raw/timetable.zip" +%Y%m%d)"
      rm -r "$data/raw/feed"
      # known mistakes of the timetable; the second place is for data that may not be published
      python3 -I prep/repair_stops.py "$work/feed.duckdb" "countries/$country-repairs.json" "$data/repairs.json"
      python3 -I prep/prepare_country.py "$country" "$work/feed.duckdb"
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" $(setting "' '.join(f'{kind}={day}' for kind, day in value['days'].items())")
      python3 -I prep/build_stations.py "$work/feed.duckdb" "$work/tmp" "$data/built"
      python3 -I prep/build_change_times.py "$data/raw/timetable.zip" "$work/feed.duckdb" "$data/built/change-times.bin"
      python3 -I prep/set_change_times.py "$country" "$work/feed.duckdb" "$data/built" "$data/built/change-times.bin"
      for kind in $kinds; do python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$data/built" "$country" "$outlines"; done ;;
    walking)
      python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$work/land.geojson" "$work/tiles" "$work/tiles_on_land" "$data/built/stations.raw.bin"
      rm -rf "$work/walk"; mkdir -p "$work/walk"
      python3 -I walking/station_points.py "$work/walk_graph" "$data/built/stations.raw.bin" "$data/built/stations.walk.bin"
      python3 -I walking/make_station_input.py stations "$data/built/stations.raw.bin" "$work/walk/own_stations.bin"
      walking/target/release/build_walking_tables "$work/walk_graph" "$work/tiles_on_land/tiles.bin" "$work/walk/own_stations.bin" "$work/walk/own"
      python3 -I walking/pack_country.py finish "$work/tiles_on_land" "$work/walk/own" "$data/tiles"
      # the paths near the border, for the walks into the neighbouring countries; ports with a ferry abroad: "ports" in the sources file
      python3 -I walking/border_strip.py pack "$work/walk_graph" "$work/land.geojson" "$work/border-strip.bin" $(python3 -I -c "import json; print(*json.load(open('countries/$country-sources.json')).get('ports', []))") ;;
    deliver)     # what goes into the repository
      target=country-data/$country; rm -rf "$target"; mkdir -p "$target/built" "$target/tiles"
      cp "$data"/built/{stations,change-times}.bin "$target/built/"
      for kind in $kinds; do cp "$data/built/service-day-$kind.bin" "$data/built/trip-facts-$kind.tsv.gz" "$target/built/"; done
      cp "$data"/tiles/* "$target/tiles/"
      cp "$work/land.geojson" "$work/border-strip.bin" "$work/tiles_on_land/water-tiles.json" "$work/merge.json" "$target/"
      python3 -I prep/repack_zip.py "$data/raw/timetable.zip" "$target/timetable.zip"
      ls -l "$target"; du -sm "$target" ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
