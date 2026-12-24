#!/bin/bash
# Builds Sweden alone, without Germany's files and without joining it to a neighbour. countries/sweden.md says what and why.
#
#   countries/sweden/build.sh [graph|tiles|timetable|water|walking|missing|strip|pack] ...      without a step: all of them, in this order
#
# Needs in data/sweden/raw: timetable.zip, openstreetmap.osm.pbf and kontur_population.gpkg (addresses in countries/sweden.md),
# Python packages duckdb, h3, numpy, osmium, scipy, shapely, and Rust. 14 GB of memory; "water" must run alone.
set -euo pipefail
cd "$(dirname "$0")/../.."
data=data/sweden; work=$data/work; relation=52822
mkdir -p "$work/tmp" "$data/built"
for step in ${*:-graph tiles timetable water walking missing strip pack}; do
  echo "== sweden: $step"
  case $step in
    graph)
      (cd walking && cargo build --release)
      walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" $relation ;;
    tiles)       # an empty list stands for "tiles a neighbour already has"
      python3 -I walking/make_tiles.py germany "$work/walk_graph" $relation "$work/tiles_coarse.bin" "$work/land.geojson" "$work/outline.geojson"
      : > "$work/no_tiles.bin"
      python3 -I walking/make_country_tiles.py "$work/tiles_coarse.bin" "$work/no_tiles.bin" "$data/raw/kontur_population.gpkg" 20 "$work/tiles" "$work/outline.geojson" ;;
    timetable)
      rm -rf "$data/raw/feed" "$work/feed.duckdb"; mkdir -p "$data/raw/feed"; unzip -qo "$data/raw/timetable.zip" -d "$data/raw/feed"
      python3 -I prep/load_feed.py "$data/raw/feed" "$work/feed.duckdb" "$work"
      rm -r "$data/raw/feed"
      python3 -I prep/repair_stops.py "$work/feed.duckdb" countries/sweden-repairs.json
      python3 -I prep/prepare_country.py sweden "$work/feed.duckdb"
      python3 -I countries/sweden/carry_lines_on.py sweden "$work/feed.duckdb" countries/sweden-carried-on.json
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" \
        $(python3 -I -c "import json; print(' '.join(f'{kind}={day}' for kind, day in json.load(open('countries.json'))['neighbours']['sweden']['days'].items()))")
      python3 -I countries/sweden/tidy_service_days.py sweden "$work/feed.duckdb"
      # with the station-ids.txt of the published version (same timetable.zip) stations keep their numbers and new ones follow, so links stay valid
      kept="$data/raw/station-ids.txt"; [ -e "$kept" ] || kept=
      python3 -I prep/build_stations.py "$work/feed.duckdb" "$work/tmp" "$data/built" ${kept:+"$kept"}
      python3 -I prep/build_change_times.py "$data/raw/timetable.zip" "$work/feed.duckdb" "$data/built/change-times.bin"
      python3 -I prep/set_change_times.py sweden "$work/feed.duckdb" "$data/built" "$data/built/change-times.bin"
      pids=()
      for kind in weekday friday saturday sunday; do
        python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$data/built" sweden "sweden=$work/land.geojson" & pids+=($!)
      done
      for pid in "${pids[@]}"; do wait "$pid"; done
      # the ships to Gotland close their check-in 20 minutes before (countries/ship-check-in.json)
      rm -rf "$data/built-check-in"; python3 -I prep/ship_check_in.py sweden "$data/built" "$data/built-check-in"
      rm -rf "$data/built"; python3 -I prep/unpack_built.py "$data/built-check-in" "$data/built"; rm -r "$data/built-check-in" ;;
    water)
      python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$work/land.geojson" "$work/tiles" "$work/tiles_on_land" "$data/built/stations.raw.bin" ;;
    walking)
      python3 -I walking/make_station_input.py stations "$data/built/stations.raw.bin" "$work/own_stations.bin"
      python3 -I walking/connect_stops.py "$work/walk_graph" "$work/own_stations.bin" "$work/land.geojson" "$work/connected_graph"
      python3 -I countries/sweden/count_island_paths.py "$work/connected_graph" "$work/land.geojson" "$work/island_graph"
      # farther stops and changes on foot are chosen by line, so the service days come first; writes $work/lines/own_stations.bin beside the tables
      walking/walks_by_line.sh "$data/built" "$work/island_graph" "$work/tiles_on_land/tiles.bin" "$work/lines/walk" ;;
    missing)     # stops the lists lack (walking/README.md, "Missing stops"); once per build of the walks
      rm -rf "$work/missing"
      ROUNDS=10 CHECK=1 walking/missing_stops.sh "$data/built" "$work/island_graph" "$work/tiles_on_land/tiles.bin" "$work/lines/walk" "$work/tiles_on_land/population.bin" "$work/missing" ;;
    strip)       # the paths near the land border and around every port with a ferry abroad (Ystad, Trelleborg, Malmö, Helsingborg, Halmstad,
                 # Göteborg, Strömstad, Karlshamn, Karlskrona, Nynäshamn, Stockholm, Kapellskär, Grisslehamn, Umeå)
      python3 -I walking/border_strip.py pack "$work/walk_graph" "$work/land.geojson" "$work/border-strip.bin" 55.427,13.826 55.372,13.156 55.619,13.000 \
        56.044,12.693 56.657,12.849 57.701,11.943 58.939,11.169 56.156,14.824 56.166,15.634 58.901,17.954 59.340,18.110 59.720,19.065 60.100,18.810 63.676,20.348 ;;
    pack)        # the finished files, for the repository
      # Norway and Finland are land too; Denmark is only reached over water
      python3 -I countries/sweden/land_around.py "$work/land.geojson" "$work/land_around.geojson" country-data/norway/land.geojson.gz country-data/finland/land.geojson
      python3 -I walking/pack_own_tables.py "$work/tiles_on_land" "$work/lines/walk" "$data/tiles" "$work/island_graph" "$work/land_around.geojson"
      python3 -I walking/add_timetable_walks.py "$data/tiles/footpaths.bin" "$data/built"
      mkdir -p country-data/sweden/built country-data/sweden/tiles
      cp "$data"/built/{stations,change-times,service-day-weekday,service-day-friday,service-day-saturday,service-day-sunday}.bin "$data"/built/ship-check-in.json "$data"/built/trip-facts-*.tsv.gz country-data/sweden/built/
      # walks of the published version that the new lists no longer hold come back (KEEP=<commit with the published version>)
      if [ -n "${KEEP:-}" ]; then
        rm -rf "$work/published"; mkdir -p "$work/published"; git archive "$KEEP" country-data/sweden/built/stations.bin country-data/sweden/tiles | tar -x -C "$work/published" --strip-components=2
        python3 -I walking/keep_earlier_walks.py "$work/published/tiles" "$work/published/built/stations.bin" "$data/tiles" "$data/built/stations.bin" --network "$work/island_graph" "$work/lines/own_stations.bin"
      fi
      cp "$data"/tiles/* country-data/sweden/tiles/
      cp "$work/border-strip.bin" country-data/sweden/
      # the outline to about a metre (five decimals), which halves the file
      sed -E 's/([0-9]+\.[0-9]{5})[0-9]+/\1/g' "$work/land.geojson" | gzip -9n > country-data/sweden/land.geojson.gz ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
