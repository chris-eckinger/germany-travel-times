#!/bin/bash
# Builds Estonia, Latvia, Lithuania or Finland standing alone, from the raw files to country-data/<country>/.
#
#   countries/finland-baltics/build.sh <country> [timetable|tiles|days|walking|pack] ...      without a step: all of them, in this order
# Only a build from cleared sources goes to country-data/ (CLEARED_ONLY=1 where a country has others too); a build with any
# source that is not cleared stays in data/<country>/package-complete, because this repository is public.
#
# Needs the programs of the published branch (tried on 8a52ab0 with the join of Finland, f398d01, merged in: walking/connect_stops.py, pack_own_tables.py with the whole outline);
# Lithuania's station numbers stay only with the steps of prep/ of that version too,
# Needs data/sources (the files named in sources.json), data/<country>/raw/openstreetmap.osm.pbf and kontur_population.gpkg.
# The OpenStreetMap file may cover more than the country (the three Baltic states share one): walks then also use paths across
# the border. CLEARED_ONLY=1 leaves out the timetable files whose licence is not settled.
set -euo pipefail
cd "$(dirname "$0")/../.."
country=$1; shift
steps=${*:-timetable tiles days walking pack}
here=countries/finland-baltics; data=data/$country; work=$data/work
setting() { python3 -I -c "import json; value=json.load(open('countries.json'))['neighbours']['$country']; print($1)"; }
relation=$(setting "value['outline_relation']")
options="--island-component-nodes 10"      # small islands keep to their own paths; the same for every step that joins tiles or stops to the paths
jobs=()
mkdir -p "$work/tmp" "$data/built" "$data/tiles"

for step in $steps; do
  echo "== $country: $step"
  case $step in
    timetable)
      python3 -I $here/merge_sources.py "$country" data/sources "$work/feed.duckdb" ${CLEARED_ONLY:+--cleared-only}
      python3 -I $here/keep_numbers.py aside "$work/feed.duckdb"
      python3 -I prep/prepare_country.py "$country" "$work/feed.duckdb"
      python3 -I $here/keep_numbers.py back "$work/feed.duckdb" "$country"
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" $(setting "' '.join(f'{kind}={day}' for kind, day in value['days'].items())")
      python3 -I $here/drop_doubles.py "$work/feed.duckdb"
      python3 -I $here/keep_numbers.py mark "$work/feed.duckdb"
      python3 -I $here/german_clock.py "$work/feed.duckdb"
      # the numbers of the published build; kept as they are when this step runs again. Take the file away once a newer build is published
      [ -e "$work/published-ids.txt" ] || [ ! -e "$data/built/station-ids.txt" ] || cp "$data/built/station-ids.txt" "$work/published-ids.txt"
      python3 -I $here/keep_numbers.py build "$work/feed.duckdb" "$work/tmp" "$data/built" $([ ! -e "$work/published-ids.txt" ] || echo "$work/published-ids.txt")
      python3 -I prep/build_change_times.py "$work/timetable.zip" "$work/feed.duckdb" "$data/built/change-times.bin"
      python3 -I prep/set_change_times.py "$country" "$work/feed.duckdb" "$data/built" "$data/built/change-times.bin" ;;
    tiles)       # the walking graph, the outline, the tiles in both sizes with their residents, without open water
      [ -e "$work/walk_graph/outline_relation_$relation.json" ] || walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$relation"
      python3 -I walking/make_tiles.py germany "$work/walk_graph" "$relation" "$work/tiles_coarse.bin" "$work/land.geojson" "$work/outline.geojson"
      : > "$work/no_tiles.bin"
      python3 -I walking/make_country_tiles.py "$work/tiles_coarse.bin" "$work/no_tiles.bin" "$data/raw/kontur_population.gpkg" 20 "$work/tiles" "$work/outline.geojson"
      python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$work/land.geojson" "$work/tiles" "$work/tiles_on_land" "$data/built/stations.raw.bin" ;;
    days)        # the four kinds of day need the outline, so they come after the tiles; the walks need the days
      rm -f "$data/built/ship-check-in.json"      # of an earlier run
      for kind in weekday friday saturday sunday; do
        python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$data/built" "$country" "$country=$work/land.geojson" > "$work/day-$kind.log" 2>&1 &
        jobs[${#jobs[@]}]=$!
      done
      for job in "${jobs[@]}"; do wait "$job"; done
      cat "$work"/day-*.log
      # stops in the wrong place and impossible times; checks/wrong_stations_live.py on the result must end with 0
      rm -rf "$work/repaired" "$work/evened"
      from=$data/built
      if [ -e "countries/$country-repairs.json" ]; then python3 -I prep/repair_built.py "$data/built" "countries/$country-repairs.json" "$work/repaired"; from=$work/repaired; fi
      python3 -I $here/even_out.py "$from" "$work/evened"
      if [ -e countries/ship-check-in.json ] && python3 -I -c "import json, sys; sys.exit('$country' not in json.load(open('countries/ship-check-in.json')))"; then
        python3 -I prep/ship_check_in.py "$country" "$work/evened" "$work/checked-in"; rm -rf "$work/evened"; mv "$work/checked-in" "$work/evened"      # ships leave when their check-in closes
        cp "$work/evened/ship-check-in.json" "$data/built/"
      fi
      python3 -I prep/unpack_built.py "$work/evened" "$data/built"
      cp "$work/evened"/service-day-*.bin "$work/evened/stations.bin" "$data/built/"
      rm -rf "$work/repaired" "$work/evened" "$work/checked-in" ;;
    walking)     # the walks chosen by line (walking/README.md)
      case $country in estonia|latvia|lithuania) lands="data/estonia data/latvia data/lithuania" ;; *) lands=$data ;; esac
      python3 -I $here/land_around.py "$work/land_around.geojson" $(printf '%s/work/land.geojson ' $lands)
      python3 -I walking/make_station_input.py stations "$data/built/stations.raw.bin" "$work/own_stations.bin"
      python3 -I walking/connect_stops.py "$work/walk_graph" "$work/own_stations.bin" "$work/land_around.geojson" "$work/connected_graph"
      rm -rf "$work/walk"
      walking/walks_by_line.sh "$data/built" "$work/connected_graph" "$work/tiles_on_land/tiles.bin" "$work/walk" $options
      rm -rf "$work/missing"      # stops that a list lacks; many rounds, as the countries are thinly settled
      WALK_OPTIONS=$options ROUNDS=${ROUNDS:-10} walking/missing_stops.sh "$data/built" "$work/connected_graph" "$work/tiles_on_land/tiles.bin" "$work/walk" "$work/tiles_on_land/population.bin" "$work/missing"
      rm -rf "$work/missing"
      # "walk_before": the walks of the published build (work/walk), so that a new stop pushes none of them out
      [ ! -d "$work/walk_before" ] || python3 -I $here/keep_walks.py "$work/walk" "$work/walk_before" "$work/own_stations.bin" ;;
    pack)
      ports=$(python3 -I -c "import json; print(' '.join(f'{a},{b}' for a, b in json.load(open('$here/sources.json'))['$country']['ports'].values()))")
      python3 -I walking/border_strip.py pack "$work/walk_graph" "$work/land.geojson" "$work/border-strip.bin" $ports
      python3 -I $here/pack.py "$country" "$data"
      if [ -e walking/add_terminals.py ] && [ -d "country-data/$country/tiles" ]; then      # from a ship's berth through the terminal to the stops around it
        rm -rf "$work/terminal_graph"; cp -r "$work/connected_graph" "$work/terminal_graph"
        python3 -I walking/add_terminals.py passages "$work/terminal_graph" countries/terminals.json
        python3 -I walking/add_terminals.py own "$work/terminal_graph" countries/terminals.json "country-data/$country/tiles/footpaths.bin" "country-data/$country/built/stations.bin"
        rm -rf "$work/terminal_graph"
      fi
      # changes on foot that the timetable names, where ours are longer or missing
      python3 -I walking/add_timetable_walks.py "country-data/$country/tiles/footpaths.bin" "$data/built"
      # ship stops from which nobody could change to a stop on land; the path map before connect_stops.py, whose straight links are no paths
      python3 -I walking/harbour_walks.py "country-data/$country/tiles/footpaths.bin" "country-data/$country/built" "$work/walk_graph" "$work/own_stations.bin" ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
