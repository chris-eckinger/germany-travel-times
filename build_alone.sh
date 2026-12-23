#!/usr/bin/env bash
# Builds a country that stands alone: without Germany's files and without joining it to a neighbour. For countries whose
# timetable is put together from many files (countries/sources/<country>.json, prep/merge_feeds.py).
#
#   ./build_alone.sh <country> [tiles|merge|timetable|walking|pack] ...      without a step: all of them, in this order
#
# Needs in data/<country>/raw: files/<id>.zip (every file of countries/sources/<country>.json), openstreetmap.osm.pbf and
# kontur_population.gpkg. Two versions are kept apart: VERSION=cleared (the default) leaves out every file whose licence is not
# confirmed, VERSION=complete takes all. Only the cleared one may be pushed, and only it can be packed.
set -euo pipefail
cd "$(dirname "$0")"
country=$1; shift
steps=${*:-tiles merge timetable walking pack}
version=${VERSION:-cleared}; options=; [ "$version" = complete ] || options=--cleared-only
raw=data/$country/raw; area=data/$country/work             # the same for both versions
data=data/$country/$version; work=$data/work; outlines=$country=$area/land.geojson; sources=countries/sources/$country.json
setting() { python3 -I -c "import json; value=json.load(open('countries.json'))['neighbours']['$country']; print($1)"; }
mkdir -p "$work/tmp" "$area" "$raw"

for step in $steps; do
  echo "== $country: $step"
  case $step in
    tiles)
      [ -e "$area/walk_graph" ] || walking/target/release/extract_walk_graph "$raw/openstreetmap.osm.pbf" "$area/walk_graph" "$(setting "value['outline_relation']")" $(setting "*value.get('more_outline_relations', [])")
      # areas that belong on the map but not to the country's own outline (the British bases on Cyprus)
      python3 -I -c "import json, sys; files = sys.argv[1:]; json.dump([way for file in files for way in json.load(open(file))], open('$area/walk_graph/outline_relation_all.json', 'w'))" \
        $(setting "*(f'$area/walk_graph/outline_relation_{number}.json' for number in [value['outline_relation'], *value.get('more_outline_relations', [])])")
      python3 -I walking/make_tiles.py germany "$area/walk_graph" all "$area/tiles_coarse.bin" "$area/land.geojson" "$area/outline.geojson"
      : > "$area/no_tiles.bin"                                 # no first country whose tiles would have to be left out
      python3 -I walking/make_country_tiles.py "$area/tiles_coarse.bin" "$area/no_tiles.bin" "$raw/kontur_population.gpkg" 20 "$area/tiles" "$area/outline.geojson" ;;
    merge)
      python3 -I prep/merge_feeds.py "$sources" "$raw/files" "$data/timetable.zip" "$work/merge.json" $options ;;
    timetable)
      rm -rf "$work/feed.duckdb" "$work/feed"; mkdir -p "$work/feed"
      unzip -qo "$data/timetable.zip" -d "$work/feed"
      python3 -I prep/load_feed.py "$work/feed" "$work/feed.duckdb" "$work/tmp" "$(date -r "$data/timetable.zip" +%Y%m%d)"
      rm -r "$work/feed"
      python3 -I prep/prepare_country.py "$country" "$work/feed.duckdb"
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" $(setting "' '.join(f'{kind}={day}' for kind, day in value['days'].items())")
      python3 -I prep/build_stations.py "$work/feed.duckdb" "$work/tmp" "$data/built"
      python3 -I prep/build_change_times.py "$data/timetable.zip" "$work/feed.duckdb" "$data/built/change-times.bin"
      python3 -I prep/set_change_times.py "$country" "$work/feed.duckdb" "$data/built" "$data/built/change-times.bin"
      for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$data/built" "$country" "$outlines" & done; wait ;;
    walking)
      python3 -I walking/leave_out_water.py "$raw/openstreetmap.osm.pbf" "$area/walk_graph" "$area/land.geojson" "$area/tiles" "$work/tiles_on_land" "$data/built/stations.raw.bin"
      python3 -I walking/make_station_input.py stations "$data/built/stations.raw.bin" "$work/stations.bin"
      rm -rf "$work/walk"
      walking/target/release/build_walking_tables "$area/walk_graph" "$work/tiles_on_land/tiles.bin" "$work/stations.bin" "$work/walk"
      python3 -I walking/pack_country_tables.py "$work/walk" "$work/tiles_on_land" "$(wc -l < "$data/built/station-ids.txt")" "$data/tiles" ;;
    pack)
      [ "$version" = cleared ] || { echo "only the cleared version is packed"; exit 1; }
      python3 -I walking/border_strip.py pack "$area/walk_graph" "$area/land.geojson" "$work/border-strip.bin"
      python3 -I pack_country_data.py "$country" ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
