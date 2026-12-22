#!/bin/bash
# Builds everything the site needs of one neighbouring country from its raw files. prep/README.md and walking/README.md
# ("Neighbouring countries") say what each step does. Germany must have been built before. Nothing of Germany's is changed.
#
#   ./build_country.sh <country> [tiles|timetable|joining|walking|ticket] ...      without a step: all of them, in this order
#
# Needs in data/<country>/raw: timetable.zip (or the files named under timetable_files in countries.json), openstreetmap.osm.pbf and kontur_population.gpkg (addresses in countries.json
# and COUNTRY-RESEARCH.md). THREADS limits the walking tables (default: all cores).
set -euo pipefail
cd "$(dirname "$0")"
country=$1; shift
steps=${*:-tiles timetable joining walking ticket}
data=data/$country; work=$data/work; germany=data/walking/work/germany_land.geojson
# the countries it is joined with: those named under "links" that stand before it in countries.json (the later one of a pair holds the link)
partners=$(python3 -I -c "
import json
every = json.load(open('countries.json'))['neighbours']; names = list(every)
print(*[name for name in ['germany'] + names[:names.index('$country')] if name in every['$country'].get('links', ['germany'])])")
built_of() { [ "$1" = germany ] && echo data/built/native || echo "data/$1/built"; }
feed_of() { [ "$1" = germany ] && echo data/work/feed.duckdb || echo "data/$1/work/feed.duckdb"; }
outlines=germany=$germany
for other in $partners; do [ "$other" = germany ] || [ ! -e "data/$other/work/land.geojson" ] || outlines=$outlines,$other=data/$other/work/land.geojson; done
outlines=$outlines,$country=$work/land.geojson
setting() { python3 -I -c "import json,sys; value=json.load(open('countries.json'))['neighbours']['$country']; print($1)"; }
mkdir -p "$work/tmp" "$data/raw"
# a country of several timetable files: <name>=<file>,<name>=<file>
timetable=$(setting "','.join(f'{name}=$data/raw/{file}' for name, file in value.get('timetable_files', {}).items())"); timetable=${timetable:-$data/raw/timetable.zip}
# the countries before this one in countries.json: a tile on a shared river belongs to the first of them
before=data/walking/work/tiles_germany.bin
for other in $(python3 -I -c "import json; names=list(json.load(open('countries.json'))['neighbours']); print(*names[:names.index('$country')])"); do
  [ ! -e "data/$other/work/tiles_coarse.bin" ] || before=$before,data/$other/work/tiles_coarse.bin
done
[ -z "${THREADS:-}" ] || export RAYON_NUM_THREADS=$THREADS

for step in $steps; do
  echo "== $country: $step"
  case $step in
    tiles)       # the walking graph, the outline and the tiles in both sizes with their residents
      [ -e "$work/walk_graph" ] || walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$(setting "value['outline_relation']")"
      python3 -I walking/make_tiles.py germany "$work/walk_graph" "$(setting "value['outline_relation']")" "$work/tiles_coarse.bin" "$work/land.geojson"
      python3 -I walking/make_country_tiles.py "$work/tiles_coarse.bin" "$before" "$data/raw/kontur_population.gpkg" 20 "$work/tiles" ;;
    timetable)   # stations and the four kinds of day (marked by country, so the step "tiles" comes first)
      if [ ! -e "$work/feed.duckdb" ]; then
        folders=""; newest=0
        for entry in ${timetable//,/ }; do
          case $entry in *=*) name=${entry%%=*}; file=${entry#*=}; folder=$data/raw/feed/$name; folders=$folders,$name=$folder ;; *) file=$entry; folder=$data/raw/feed; folders=,$folder ;; esac
          mkdir -p "$folder"; unzip -qo "$file" -x shapes.txt -d "$folder" || [ $? = 11 ]     # 11: no shapes.txt in it
          version=$(date -r "$file" +%Y%m%d); [ "$version" -le "$newest" ] || newest=$version
        done
        python3 -I prep/load_feed.py "${folders#,}" "$work/feed.duckdb" "$work" "$newest"
        rm -r "$data/raw/feed"
        python3 -I prep/prepare_country.py "$country" "$work/feed.duckdb"
      fi
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" $(setting "' '.join(f'{kind}={day}' for kind, day in value['days'].items())")
      python3 -I prep/build_stations.py "$work/feed.duckdb" "$work/tmp" "$data/built"
      python3 -I prep/build_change_times.py "$timetable" "$work/feed.duckdb" "$data/built/change-times.bin"
      python3 -I prep/set_change_times.py "$country" "$work/feed.duckdb" "$data/built" "$data/built/change-times.bin"
      for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$data/built" "$country" "$outlines"; done ;;
    joining)     # the links to the countries before it; every report (link-report.txt) has to be read, see prep/README.md
      for other in $partners; do
        [ -e "$(built_of "$other")/stations.raw.bin" ] || { echo "$other is not built, no link"; continue; }
        python3 -I prep/link_countries.py "$other" "$country" "$(built_of "$other")" "$data/built" "$(feed_of "$other")" "$work/feed.duckdb" "$outlines" "$data/link-$other" > "$work/link-output-$other.txt"
        tail -1 "$work/link-output-$other.txt"
      done ;;
    walking)     # the country's walking tables, and what crosses the border
      python3 -I walking/merge_walk_graphs.py "$work/walk_graph" data/osm/walk_graph 0.35 "$work/joint_graph"
      python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$work/land.geojson" "$work/tiles" "$work/tiles_on_land" "$data/built/stations.raw.bin" data/built/native/stations.raw.bin
      files="data/built/native/stations.raw.bin $data/built/stations.raw.bin $data/link-germany $work/tiles_on_land data/walking/work/tiles_germany.bin data/walking/germany/plain $work/walk $germany $data/tiles"
      rm -rf "$work/walk"          # part files of an earlier, larger build must not stay behind
      python3 -I walking/link_walking.py prepare $files
      walking/target/release/build_walking_tables "$work/joint_graph" "$work/tiles_on_land/tiles.bin" "$work/walk/own_stations.bin" "$work/walk/own"
      walking/target/release/build_walking_tables "$work/joint_graph" "$work/walk/joint_tiles.bin" "$work/walk/joint_stations.bin" "$work/walk/joint"
      python3 -I walking/link_walking.py finish $files ;;
    ticket)      # the walks to the stations the Deutschlandticket covers; after "walking" and whenever the joining changed
      files="data/built/native/stations.raw.bin $data/built/stations.raw.bin $data/link-germany $work/tiles_on_land data/walking/work/tiles_germany.bin data/walking/germany/plain $work/walk $germany $data/tiles"
      python3 -I walking/link_walking.py ticket-prepare $files
      walking/target/release/build_walking_tables "$work/joint_graph" "$work/tiles_on_land/tiles.bin" "$work/walk/ticket_stations.bin" "$work/walk/ticket" --ticket-lists
      python3 -I walking/link_walking.py ticket-finish $files ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
