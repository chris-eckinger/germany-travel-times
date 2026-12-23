#!/bin/bash
# The timetable of a country whose operators publish separately (countries/<country>-sources.json), standing alone.
#
#   ./build_country_of_many_files.sh <country> <complete|cleared> [tiles|read|merge|timetable|walking] ...      without a step: all of them
#
# cleared: only the sources with "cleared": true. Only what is made from them may be published. complete: all sources; it stays on
# the machine. Needs the files in data/<country>/raw/sources (NeTEx files turned into GTFS by prep/netex_to_gtfs.py) and
# the raw files build_country.sh names (OpenStreetMap, Kontur). Results: data/<country>/<complete|cleared>/built and timetable.zip.
set -euo pipefail
cd "$(dirname "$0")"
country=$1; version=$2; shift 2
steps=${*:-tiles read merge timetable walking}
data=data/$country; work=$data/$version/work; built=$data/$version/built; zip=$data/$version/timetable.zip; sources=countries/$country-sources.json
setting() { python3 -I -c "import json,sys; value=json.load(open('countries.json'))['neighbours']['$country']; print($1)"; }
mkdir -p "$work/tmp" "$built"
for step in $steps; do
  echo "== $country, $version: $step"
  case $step in
    tiles)       # for a country standing alone; no other country's tiles are left out
      if [ ! -e "$data/work/walk_graph" ]; then walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$data/work/walk_graph" "$(setting "value['outline_relation']")"; fi
      python3 -I walking/make_tiles.py germany "$data/work/walk_graph" "$(setting "value['outline_relation']")" "$data/work/tiles_coarse.bin" "$data/work/land.geojson" "$data/work/outline.geojson"
      : > "$data/work/no-tiles.bin"
      python3 -I walking/make_country_tiles.py "$data/work/tiles_coarse.bin" "$data/work/no-tiles.bin" "$data/raw/kontur_population.gpkg" 20 "$data/work/tiles" "$data/work/outline.geojson" ;;
    read) python3 -I prep/merge_operator_feeds.py read "$sources" "$data/raw/sources" "$data/work/sources" ;;
    merge) python3 -I prep/merge_operator_feeds.py merge "$sources" "$data/work/sources" "$work" "$country" "$zip" $([ "$version" = cleared ] && echo --only-cleared) ;;
    timetable)
      rm -rf "$work/feed.duckdb" "$work/feed"; mkdir -p "$work/feed"; unzip -qo "$zip" -d "$work/feed"
      python3 -I prep/load_feed.py "$work/feed" "$work/feed.duckdb" "$work" "$(date -r "$zip" +%Y%m%d)"; rm -r "$work/feed"
      python3 -I prep/prepare_country.py "$country" "$work/feed.duckdb"
      [ ! -e "prep/names_$country.py" ] || python3 -I "prep/names_$country.py" "$data/raw/openstreetmap.osm.pbf" "$work/feed.duckdb" "$data/raw/sources"
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" $(setting "' '.join(f'{kind}={day}' for kind, day in value['days'].items())")
      python3 -I prep/build_stations.py "$work/feed.duckdb" "$work/tmp" "$built"
      python3 -I prep/build_change_times.py "$zip" "$work/feed.duckdb" "$built/change-times.bin"
      python3 -I prep/set_change_times.py "$country" "$work/feed.duckdb" "$built" "$built/change-times.bin"
      for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$built" "$country" "$country=$data/work/land.geojson"; done
      # impossible times (checks/wrong_stations_live.py); data/<country>/repairs.json is for a file that may not be published
      for repairs in "countries/$country-repairs.json" "data/$country/repairs.json"; do
        [ -e "$repairs" ] || continue
        rm -rf "$work/spread" "$work/repaired"; from=$built
        if python3 -I -c "import json, sys; sys.exit(not json.load(open('$repairs')).get('spread_repeated_times'))"; then from=$work/spread; python3 -I prep/spread_repeated_times.py "$built" "$from"; fi
        python3 -I prep/repair_built.py "$from" "$repairs" "$work/repaired"
        python3 -I prep/unpack_built.py "$work/repaired" "$built"; rm -rf "$work/spread" "$work/repaired"
      done ;;
    walking)     # hours for a large country are possible: each part that is finished is skipped the next time (delete $work/walk to start again)
      walk=$work/walk; mkdir -p "$walk"
      part() { if [ -e "$walk/$1.done" ]; then echo "$1: done before"; else shift_name=$1; shift; "$@"; touch "$walk/$shift_name.done"; fi; }
      part strip python3 -I walking/border_strip.py pack "$data/work/walk_graph" "$data/work/land.geojson" "$walk/border-strip.bin" $(python3 -I -c "import json; print(*json.load(open('$sources')).get('ports', []))")
      part water python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$data/work/walk_graph" "$data/work/land.geojson" "$data/work/tiles" "$walk/tiles_on_land" "$built/stations.raw.bin"
      part input python3 -I walking/make_station_input.py stations "$built/stations.raw.bin" "$walk/own_stations.bin"
      part tables walking/target/release/build_walking_tables "$data/work/walk_graph" "$walk/tiles_on_land/tiles.bin" "$walk/own_stations.bin" "$walk/own"
      sea=""        # walks over the sea are looked for only where the outline holds sea
      python3 -I -c "import json,sys; sys.exit(json.load(open('$data/work/land.geojson'))['geometry'] != json.load(open('$data/work/outline.geojson'))['geometry'])" || sea="$data/work/walk_graph $data/work/land.geojson $data/work/outline.geojson"
      part pack python3 -I walking/pack_own_tables.py "$walk/tiles_on_land" "$walk/own" "$data/$version/tiles" $sea ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
