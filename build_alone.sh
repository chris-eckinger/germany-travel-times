#!/usr/bin/env bash
# Builds a country that stands alone: without Germany's files and without joining it to a neighbour. For countries whose
# timetable is put together from many files (countries/sources/<country>.json, prep/merge_feeds.py).
#
#   ./build_alone.sh <country> [tiles|merge|timetable|joining|water|walking|pack] ...      without a step: all of them, in this order
#
# "joining" and "walking" also make the link to every country named under "links" that stands earlier in countries.json and was built
# by this script in the same version (Bulgaria: to Romania). Build the earlier one first. No link to Germany is made here.
#
# Needs in data/<country>/raw: files/<id>.zip (every file of countries/sources/<country>.json), openstreetmap.osm.pbf and
# kontur_population.gpkg. Two versions are kept apart: VERSION=cleared (the default) leaves out every file whose licence is not
# confirmed, VERSION=private leaves out only those whose terms do not allow the use without consent,
# VERSION=complete takes all. Only the cleared one may be pushed, and only it can be packed.
set -euo pipefail
cd "$(dirname "$0")"
country=$1; shift
steps=${*:-tiles merge timetable joining water walking pack}
version=${VERSION:-cleared}; options=--cleared-only; [ "$version" != private ] || options=--unless-forbidden; [ "$version" != complete ] || options=
raw=data/$country/raw; area=data/$country/work             # the same for both versions
data=data/$country/$version; work=$data/work; outlines=$country=$area/land.geojson; sources=countries/sources/$country.json
setting() { python3 -I -c "import json; value=json.load(open('countries.json'))['neighbours']['$country']; print($1)"; }
mkdir -p "$work/tmp" "$area" "$raw"
partners=
for other in $(python3 -I -c "
import json
every = json.load(open('countries.json'))['neighbours']; names = list(every)
print(*[name for name in names[:names.index('$country')] if name in every['$country']['links']])"); do
  [ ! -e "data/$other/$version/built/stations.raw.bin" ] || partners="$partners $other"
done
for other in $partners; do outlines=$other=data/$other/work/land.geojson,$outlines; done

for step in $steps; do
  echo "== $country: $step"
  case $step in
    tiles)
      [ -e "$area/walk_graph" ] || walking/target/release/extract_walk_graph "$raw/openstreetmap.osm.pbf" "$area/walk_graph" "$(setting "value['outline_relation']")" $(setting "*value.get('more_outline_relations', [])")
      # areas that belong on the map but not to the country's own outline (the British bases on Cyprus)
      python3 -I -c "import json, sys; files = sys.argv[1:]; json.dump([way for file in files for way in json.load(open(file))], open('$area/walk_graph/outline_relation_all.json', 'w'))" \
        $(setting "*(f'$area/walk_graph/outline_relation_{number}.json' for number in [value['outline_relation'], *value.get('more_outline_relations', [])])")
      python3 -I walking/make_tiles.py germany "$area/walk_graph" all "$area/tiles_coarse.bin" "$area/land.geojson" "$area/outline.geojson"
      : > "$area/no_tiles.bin"                                 # a tile on a shared river belongs to the country that stands first
      for other in $partners; do cat "data/$other/work/tiles_coarse.bin" >> "$area/no_tiles.bin"; done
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
    joining)     # every report (link-report.txt) has to be read, see prep/README.md
      for other in $partners; do
        python3 -I prep/link_countries.py "$other" "$country" "data/$other/$version/built" "$data/built" "data/$other/$version/work/feed.duckdb" "$work/feed.duckdb" "$outlines" "$data/link-$other" > "$work/link-output-$other.txt"
        tail -1 "$work/link-output-$other.txt"
      done ;;
    water)       # the tiles without open water; reads the whole map file, some minutes
      others=; for other in $partners; do others="$others data/$other/$version/built/stations.raw.bin"; done
      python3 -I walking/leave_out_water.py "$raw/openstreetmap.osm.pbf" "$area/walk_graph" "$area/land.geojson" "$area/tiles" "$work/tiles_on_land" "$data/built/stations.raw.bin" $others $(setting "'--wide-water' if value.get('wide_water') else ''") ;;
    walking)
      graphs=; for other in $partners; do graphs=$graphs,data/$other/work/walk_graph; done
      python3 -I walking/make_station_input.py stations "$data/built/stations.raw.bin" "$work/own_stations.bin"
      graph=$area/walk_graph
      if [ -n "$graphs" ]; then python3 -I walking/merge_walk_graphs.py "$graph" "${graphs#,}" 0.35 "$work/both_graphs"; graph=$work/both_graphs; fi
      python3 -I walking/connect_stops.py "$graph" "$work/own_stations.bin" "$area/land.geojson" "$work/joint_graph"
      rm -rf "$work/walk" "$work"/walk-*
      walking/target/release/build_walking_tables "$work/joint_graph" "$work/tiles_on_land/tiles.bin" "$work/own_stations.bin" "$work/walk/own"
      for other in $partners; do
        first=data/$other/$version; walk=$work/walk-$other
        files="$first/built/stations.raw.bin $data/built/stations.raw.bin $data/link-$other $work/tiles_on_land $first/work/tiles_on_land/tiles.bin $first/work/walk/own $walk data/$other/work/land.geojson $data/tiles"
        mkdir -p "$walk"; ln -sfn "$(realpath "$work/walk/own")" "$walk/own"
        python3 -I walking/link_walking.py prepare $files
        walking/target/release/build_walking_tables "$work/joint_graph" "$walk/joint_tiles.bin" "$walk/joint_stations.bin" "$walk/joint"
        python3 -I walking/link_walking.py finish $files
      done
      cp "$work/own_stations.bin" "$work/walk/own_stations.bin"          # where pack_own_tables.py looks for it
      python3 -I walking/pack_own_tables.py "$work/tiles_on_land" "$work/walk/own" "$data/tiles" "$work/joint_graph" "$area/land.geojson" "$area/outline.geojson"
      for other in $partners; do python3 -I walking/link_without_water.py "$data/link-$other" "data/$other/$version/work/walk/own" "$work/walk/own" "$work/walk-$other/joint"; done
      python3 -I walking/add_timetable_walks.py "$data/tiles/footpaths.bin" "$data/built" ;;
    pack)
      [ "$version" = cleared ] || { echo "only the cleared version is packed"; exit 1; }
      python3 -I walking/border_strip.py pack "$area/walk_graph" "$area/land.geojson" "$work/border-strip.bin"
      python3 -I pack_country_data.py "$country" ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
