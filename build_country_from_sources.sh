#!/bin/bash
# Builds a country that stands alone and whose timetable comes in several files (countries/<country>-sources.json).
# build_country.sh is the way for a country with one file, joined to Germany at once. countries/README.md explains both.
#
#   ./build_country_from_sources.sh <country> cleared|private|complete [tiles|timetable|walking] ...      without a step: all, in this order
#
#   cleared     only the sources whose licence allows passing on; the package goes to country-data/<country>, which is pushed
#   private     the same sources, but the package goes to data/<country>-private/package: for trying before anything is published
#   complete    all sources; the package goes to data/<country>-complete/package, which must never be pushed (git ignores data/)
#
# Needs in data/<country>/raw: timetables/<source>.zip, openstreetmap.osm.pbf and kontur_population.gpkg.
set -euo pipefail
cd "$(dirname "$0")"
country=$1; which=$2; shift 2
steps=${*:-tiles timetable walking}
data=data/$country; tiles=$data/work; work=data/$country-$which/work; built=data/$country-$which/built
case $which in
  cleared) output=country-data/$country; only=cleared ;;
  private) output=data/$country-private/package; only=cleared ;;
  complete) output=data/$country-complete/package; only= ;;
  *) echo "say cleared, private or complete"; exit 1 ;;
esac
setting() { python3 -I -c "import json; value=json.load(open('countries.json'))['neighbours']['$country']; print($1)"; }
relation=$(setting "value['outline_relation']")
# "coast": true in the source list: homes on the shore keep their tile although its centre is in the water, stops far from a path are linked to it
# over land, and no walk leads over the sea
coast=$(python3 -I -c "import json; print(1 if json.load(open('countries/$country-sources.json')).get('coast') else '')")
mkdir -p "$tiles" "$work/tmp" "$built" "$output/tiles"

for step in $steps; do
  echo "== $country ($which): $step"
  case $step in
    tiles)
      [ -e "$tiles/walk_graph" ] || walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$tiles/walk_graph" "$relation"
      python3 -I walking/make_tiles.py germany "$tiles/walk_graph" "$relation" "$tiles/tiles_coarse.bin" "$tiles/land.geojson" "$tiles/outline.geojson"
      : > "$tiles/no_tiles.bin"      # no other country's tiles are taken out: neighbours are compared when they are joined
      python3 -I walking/make_country_tiles.py "$tiles/tiles_coarse.bin" "$tiles/no_tiles.bin" "$data/raw/kontur_population.gpkg" 20 "$tiles/tiles" ${coast:+"$tiles/outline.geojson"} ;;
    timetable)
      python3 -I prep/load_sources.py "countries/$country-sources.json" "$data/raw/timetables" "$work/feed.duckdb" "$work/tmp" $only
      python3 -I prep/prepare_country.py "$country" "$work/feed.duckdb"
      python3 -I prep/load_sources.py flatten "$work/feed.duckdb"
      python3 -I prep/load_sources.py export "$work/feed.duckdb" "$output/timetable.zip"
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" $(setting "' '.join(f'{kind}={day}' for kind, day in value['days'].items())")
      python3 -I prep/build_stations.py "$work/feed.duckdb" "$work/tmp" "$built"
      python3 -I prep/build_change_times.py "$output/timetable.zip" "$work/feed.duckdb" "$built/change-times.bin"
      python3 -I prep/set_change_times.py "$country" "$work/feed.duckdb" "$built" "$built/change-times.bin"
      for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$built" "$country" "$country=$tiles/land.geojson"; done
      python3 -I prep/add_sources.py "countries/$country-sources.json" "$work/feed.duckdb" "$built" "$output" ;;
    walking)     # PORTS: "latitude,longitude ..." of the ports with a ferry abroad. EARLIER=<package of the version before>: walks that the new lists lost are put back.
                 # ROUNDS, CHECK: see walking/missing_stops.sh
                 # GRAPH=<folder>: a path map joined with the neighbours' (walking/merge_walk_graphs.py), for ways that cross the border and come back
      python3 -I walking/border_strip.py pack "$tiles/walk_graph" "$tiles/land.geojson" "$output/border-strip.bin" ${PORTS:-}
      python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$tiles/walk_graph" "$tiles/land.geojson" "$tiles/tiles" "$work/tiles_on_land" "$built/stations.raw.bin"
      python3 -I walking/make_station_input.py stations "$built/stations.raw.bin" "$work/stations_input.bin"
      rm -rf "$work/walk" "$work/missing"; graph=${GRAPH:-$tiles/walk_graph}
      if [ "$coast" ]; then
        python3 -I walking/connect_stops.py "$graph" "$work/stations_input.bin" "$tiles/land.geojson" "$work/connected_graph"
        graph=$work/connected_graph
      fi
      walking/walks_by_line.sh "$built" "$graph" "$work/tiles_on_land/tiles.bin" "$work/walk" ${coast:+--island-component-nodes 10}
      ROUNDS=${ROUNDS:-10} walking/missing_stops.sh "$built" "$graph" "$work/tiles_on_land/tiles.bin" "$work/walk" "$work/tiles_on_land/population.bin" "$work/missing"
      if [ "$coast" ]; then      # without the walks over the sea
        python3 -I walking/pack_own_tables.py "$work/tiles_on_land" "$work/walk" "$output/tiles" "$graph" "$tiles/land.geojson" "$tiles/outline.geojson"
      else
        python3 -I walking/pack_country.py "$work/tiles_on_land" "$work/walk" "$built/stations.raw.bin" "$output/tiles"
      fi
      [ -z "${EARLIER:-}" ] || python3 -I walking/keep_earlier_walks.py "$EARLIER/tiles" "$EARLIER/built/stations.bin" "$output/tiles" "$built/stations.raw.bin" --network "$graph" "$work/own_stations.bin" ${coast:+--island-component-nodes 10}
      python3 -I walking/add_timetable_walks.py "$output/tiles/footpaths.bin" "$built"
      cp "$tiles/land.geojson" "$output/land.geojson" ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
du -sh "$output"
