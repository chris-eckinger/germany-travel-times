#!/bin/bash
# Builds Spain and Portugal and joins them with each other and with France.
#
#   countries/iberia/build.sh <cleared|private|complete> [timetable|days|water|joining|walking|pack] ...     without a step: all of them, in this order
#
# cleared:  only files that may be published. Lies in data/spain and data/portugal, where the ordinary scripts look for a country.
# private:  also files whose terms allow calculating but whose publication is not settled. data/spain-private, data/portugal-private.
# complete: every file of the lists. Not to be used before each licence is settled ("private_use" and "cleared" in countries/*-feeds.json).
# Once a licence is settled: set "cleared" to true in the list and run "cleared" again.
#
# countries.json must name France before Spain (its entry comes with France's own delivery); Python needs scipy.
# Needs data/<country>/raw/feeds/*.zip, data/<country>/raw/{openstreetmap.osm.pbf,kontur_population.gpkg}, and once per machine
# countries/iberia/prepare.sh (path networks, outlines, tiles, France as delivered). Everything not cleared stays in data/, which git ignores.
set -euo pipefail
cd "$(dirname "$0")/../.."
variant=$1; shift
case $variant in cleared) choice=--cleared-only; tail="" ;; private) choice=--private; tail=-private ;; complete) choice=""; tail=-complete ;; *) echo "unknown variant $variant"; exit 1 ;; esac
export PREP_MEMORY=${PREP_MEMORY:-4GB}
folder_of() { [ "$1" = france ] && echo data/france || echo "data/$1$tail"; }
both() { "$1" spain & local first=$!; "$1" portugal; wait $first; }      # side by side; fails when one fails
outlines=france=data/france/work/land.geojson,spain=data/spain/work/land.geojson,portugal=data/portugal/work/land.geojson

timetable() {
  local d; d=$(folder_of "$1"); mkdir -p "$d/work/tmp" "$d/raw"
  python3 -I countries/iberia/merge_feeds.py "$1" "data/$1/raw/feeds" "$d/work/merged.duckdb" "$d/work/tmp" "$d/raw/transfers.zip" $choice > "$d/work/merge.log"
  python3 -I prep/drop_double_trips.py "$d/work/merged.duckdb" "$d/work/tmp" > "$d/work/doubles.log"
  python3 -I prep/write_timetable.py "$d/work/merged.duckdb" "$d/raw/transfers.zip" "$d/work/tmp" "$d/raw/timetable.zip"
}
days() {      # the same as the step "timetable" of build_country.sh, without Germany's outline: no trip here reaches Germany
  local d; d=$(folder_of "$1"); rm -rf "$d/work/feed.duckdb" "$d/raw/feed"; mkdir -p "$d/raw/feed"
  unzip -qo "$d/raw/timetable.zip" -d "$d/raw/feed"
  {
    python3 -I prep/load_feed.py "$d/raw/feed" "$d/work/feed.duckdb" "$d/work"; rm -r "$d/raw/feed"
    python3 -I prep/prepare_country.py "$1" "$d/work/feed.duckdb"
    python3 -I prep/select_service_days.py "$d/work/feed.duckdb" "$d/work/tmp" weekday=20270107 friday=20270108 saturday=20270102 sunday=20270103
    # the published stations keep their numbers, new ones follow (the complete package has other stations and no such list)
    local numbers=(); if [ "$choice" = --cleared-only ] && [ -f "countries/$1-station-ids.txt" ]; then numbers=("countries/$1-station-ids.txt"); fi
    python3 -I prep/build_stations.py "$d/work/feed.duckdb" "$d/work/tmp" "$d/built" "${numbers[@]}"
    python3 -I prep/build_change_times.py "$d/raw/timetable.zip" "$d/work/feed.duckdb" "$d/built/change-times.bin"
    python3 -I prep/set_change_times.py "$1" "$d/work/feed.duckdb" "$d/built" "$d/built/change-times.bin"
    for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$d/work/feed.duckdb" "$d/work/tmp" $kind "$d/built" "$1" "$1=data/$1/work/land.geojson"; done
  } > "$d/work/days.log"
}
water() {
  local d; d=$(folder_of "$1")
  python3 -I walking/leave_out_water.py "data/$1/raw/openstreetmap.osm.pbf" "data/$1/work/walk_graph" "data/$1/work/land.geojson" "data/$1/work/tiles" "$d/work/tiles_on_land" \
    "$d/built/stations.raw.bin" "$(folder_of "$( [ "$1" = spain ] && echo france || echo spain)")/built/stations.raw.bin" > "$d/work/water.log"
}
joining() {   # <first> <second>
  local d; d=$(folder_of "$2")
  python3 -I prep/link_countries.py "$1" "$2" "$(folder_of "$1")/built" "$d/built" "$([ "$1" = france ] && echo - || echo "$(folder_of "$1")/work/feed.duckdb")" "$d/work/feed.duckdb" $outlines "$d/link-$1" > "$d/work/link-output-$1.txt"
}
walking() {   # <first> <second>: the walks of the second country, and what crosses its border with the first
  local a d; a=$(folder_of "$1"); d=$(folder_of "$2")
  local files="$a/built/stations.raw.bin $d/built/stations.raw.bin $d/link-$1 $d/work/tiles_on_land $a/work/tiles_on_land/tiles.bin $a/work/walk/own $d/work/walk-$1 data/$1/work/land.geojson $d/tiles data/france/work/land.geojson,data/spain/work/land.geojson,data/portugal/work/land.geojson"
  if [ -n "$tail" ]; then      # paths and outline are the same in every version
    ln -sfn "$(realpath "data/$2/work/joint_graph")" "$d/work/joint_graph"; ln -sfn "$(realpath "data/$2/work/land.geojson")" "$d/work/land.geojson"
  fi
  # The border is asked only within 15 km of a station of the neighbour, and only where there are paths: France comes with a strip of them,
  # and its tiles beyond it would get straight lines.
  mkdir -p "$d/work/walk_graph"; touch "$d/work/walk_graph/strip_only"
  rm -rf "$d/work/walk" "$d/work/walk-$1"; mkdir -p "$d/work/walk/own" "$d/work/walk-$1"
  ln -sfn "$(realpath "$d/work/walk/own")" "$d/work/walk-$1/own"
  local graph=data/$2/work/joint_graph        # made once by prepare.sh: it holds no timetable
  python3 -I walking/link_walking.py prepare $files
  cp "$d/work/walk-$1/own_stations.bin" "$d/work/walk/"      # pack_own_tables.py looks for it there
  walking/target/release/build_walking_tables "$graph" "$d/work/tiles_on_land/tiles.bin" "$d/work/walk-$1/own_stations.bin" "$d/work/walk/own"
  walking/target/release/build_walking_tables "$graph" "$d/work/walk-$1/joint_tiles.bin" "$d/work/walk-$1/joint_stations.bin" "$d/work/walk-$1/joint"
  python3 -I walking/link_walking.py finish $files
  # walks over the sea out again (link_walking.py does not look for them)
  python3 -I walking/pack_own_tables.py "$d/work/tiles_on_land" "$d/work/walk/own" "$d/tiles" "$graph" "data/$2/work/land.geojson" "data/$2/work/outline.geojson"
  python3 -I walking/add_timetable_walks.py "$d/tiles/footpaths.bin" "$d/built"
}
pack() {      # the finished files of one country as countries/BRIEF.md asks for them
  local d out; d=$(folder_of "$1"); [ "$variant" = cleared ] && out=country-data/$1 || out=$d/package
  mkdir -p "$out/built" "$out/tiles"; rm -f "$out"/tiles/*
  cp "$d"/built/{stations,change-times,service-day-weekday,service-day-friday,service-day-saturday,service-day-sunday}.bin "$d"/built/trip-facts-*.tsv.gz "$out/built/"
  cp "$d"/tiles/{coarse,split}-*.bin "$d/tiles/footpaths.bin" "$d/tiles/tiles.json" "$out/tiles/"
  [ "$1" = spain ] || { rm -rf "$out/link-spain"; cp -r "$d/link-spain" "$out/"; }
  cp "$d/raw/timetable.zip" "data/$1/work/land.geojson" "data/$1/work/border-strip.bin" "$out/"
}

for step in ${*:-timetable days water joining walking pack}; do
  echo "== $variant: $step $(date +%H:%M:%S)"
  case $step in
    timetable|days|water|pack) both $step ;;
    joining) joining france spain & first=$!; joining spain portugal; wait $first ;;
    walking) walking france spain; walking spain portugal ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
