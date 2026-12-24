#!/bin/bash
# Builds everything the site needs of one neighbouring country from its raw files. prep/README.md and walking/README.md
# ("Neighbouring countries") say what each step does. Germany must have been built before. Nothing of Germany's is changed.
#
#   ./build_country.sh <country> [tiles|timetable|joining|walking|ticket] ...      without a step: all of them, in this order
#
# Needs in data/<country>/raw: timetable.zip (or the files named under timetable_files in countries.json), openstreetmap.osm.pbf and kontur_population.gpkg (addresses in countries.json
# and COUNTRY-RESEARCH.md). THREADS limits the walking tables (default: all cores). JOIN_WITH=<country> joins with that one alone.
set -euo pipefail
cd "$(dirname "$0")"
country=$1; shift
steps=${*:-tiles timetable joining walking ticket}
data=data/$country; work=$data/work; germany=data/walking/work/germany_land.geojson
# Germany unpacked from country-data/germany into data/germany, like any other country (LINKS.md), instead of built here
delivered=""; [ ! -e data/germany/built/stations.raw.bin ] || { delivered=yes; germany=data/germany/work/land.geojson; }
# the countries it is joined with: those named under "links" that stand before it in countries.json (the later one of a pair holds the link)
partners=$(python3 -I -c "
import json
every = json.load(open('countries.json'))['neighbours']; names = list(every)
print(*[name for name in ['germany'] + names[:names.index('$country')] if name in every['$country'].get('links', ['germany'])])")
around=$partners; partners=${PARTNERS:-$partners}          # to build only some of its links anew; the outlines of the others still say what lies in a third country
built_of() { [ "$1$delivered" = germany ] && echo data/built/native || echo "data/$1/built"; }
feed_of() { local feed=data/$1/work/feed.duckdb; [ "$1$delivered" != germany ] || feed=data/work/feed.duckdb; [ -e "$feed" ] && echo "$feed" || echo -; }     # -: delivered finished, with its trip facts
graph_of() { [ "$1$delivered" = germany ] && echo data/osm/walk_graph || echo "data/$1/work/walk_graph"; }
walk_of() { [ "$1" = germany ] && echo "$work/walk" || echo "$work/walk-$1"; }
# the arguments of link_walking.py for the border with one of them
files_of() {
  if [ "$1$delivered" = germany ]; then first="data/walking/work/tiles_germany.bin data/walking/germany/plain"; land=$germany
  else first="data/$1/work/tiles_on_land/tiles.bin data/$1/work/walk/own"; land=data/$1/work/land.geojson; fi
  echo "$(built_of "$1")/stations.raw.bin $data/built/stations.raw.bin $data/link-$1 $work/tiles_on_land $first $(walk_of "$1") $land $data/tiles $lands"
}
outlines=germany=$germany
for other in $around; do [ "$other" = germany ] || [ ! -e "data/$other/work/land.geojson" ] || outlines=$outlines,$other=data/$other/work/land.geojson; done
outlines=$outlines,$country=$work/land.geojson
setting() { python3 -I -c "import json,sys; value=json.load(open('countries.json'))['neighbours']['$country']; print($1)"; }
mkdir -p "$work/tmp" "$data/raw"
# a country with ferries abroad ("sea_border"): no walk of its links may lead over the sea, for which the outlines of all countries around are needed
lands=""; [ "$(setting "value.get('sea_border', '')")" != True ] || lands=$(sed -E 's/(^|,)[a-z]+=/\1/g' <<< "$outlines")
# a country of several timetable files: <name>=<file>,<name>=<file>
timetable=$(setting "','.join(f'{name}=$data/raw/{file}' for name, file in value.get('timetable_files', {}).items())"); timetable=${timetable:-$data/raw/timetable.zip}
# the countries before this one in countries.json: a tile on a shared river belongs to the first of them
before=data/walking/work/tiles_germany.bin
for other in $(python3 -I -c "import json; names=list(json.load(open('countries.json'))['neighbours']); print(*names[:names.index('$country')])"); do
  [ "$other" != "$(setting "value.get('inside', '')")" ] || continue          # a part published before the whole (South Tyrol, Italy): never both on one page
  [ ! -e "data/$other/work/tiles_coarse.bin" ] || before=$before,data/$other/work/tiles_coarse.bin
done
[ -z "${THREADS:-}" ] || export RAYON_NUM_THREADS=$THREADS

# the programs are never older than their sources: an old one silently left out train stations beyond 10 km
if [ -n "$(find walking/src walking/Cargo.toml -newer walking/target/release/station_lines 2>/dev/null)" ] || [ ! -e walking/target/release/station_lines ]; then
  (cd walking && cargo build --release && touch target/release/*_tables target/release/*_graph target/release/station_lines)
fi

for step in $steps; do
  echo "== $country: $step"
  case $step in
    tiles)       # the walking graph, the outline and the tiles in both sizes with their residents
      [ -e "$work/walk_graph" ] || walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$(setting "value['outline_relation']")"
      python3 -I walking/make_tiles.py germany "$work/walk_graph" "$(setting "value['outline_relation']")" "$work/tiles_coarse.bin" "$work/land.geojson" "$work/outline.geojson"
      python3 -I walking/make_country_tiles.py "$work/tiles_coarse.bin" "$before" "$data/raw/kontur_population.gpkg" 20 "$work/tiles" "$work/outline.geojson" ;;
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
        python3 -I prep/repair_stops.py "$work/feed.duckdb" "countries/$country-repairs.json" "data/$country/repairs.json"
        python3 -I prep/prepare_country.py "$country" "$work/feed.duckdb"
        # names in the language of the place, where a country needs a script of its own for it
        [ ! -e "prep/names_$country.py" ] || python3 -I "prep/names_$country.py" "$data/raw/openstreetmap.osm.pbf" "$work/feed.duckdb" "$data/raw"
      fi
      python3 -I prep/select_service_days.py "$work/feed.duckdb" "$work/tmp" $(setting "' '.join([*(f'{kind}={day}' for kind, day in value['days'].items()), *(['line_days=$country'] if 'line_days' in value else [])])")
      python3 -I prep/build_stations.py "$work/feed.duckdb" "$work/tmp" "$data/built"
      [ -z "$(setting "value.get('ended_operators', '')")" ] || python3 -I prep/add_ended_operators.py stations "$country" "$work/feed.duckdb" "$data/built"      # operators whose calendar ends before the sample days
      python3 -I prep/build_change_times.py "$timetable" "$work/feed.duckdb" "$data/built/change-times.bin"
      python3 -I prep/set_change_times.py "$country" "$work/feed.duckdb" "$data/built" "$data/built/change-times.bin"
      for kind in weekday friday saturday sunday; do python3 -I prep/build_service_day.py "$work/feed.duckdb" "$work/tmp" $kind "$data/built" "$country" "$outlines"; done
      [ -z "$(setting "value.get('ended_operators', '')")" ] || python3 -I prep/add_ended_operators.py days "$country" "$work/feed.duckdb" "$data/built" ;;
    joining)     # the links to the countries before it; every report (link-report.txt) has to be read, see prep/README.md
      for other in ${JOIN_WITH:-$partners}; do
        [ -e "$(built_of "$other")/stations.raw.bin" ] || { echo "$other is not built, no link"; continue; }
        python3 -I prep/link_countries.py "$other" "$country" "$(built_of "$other")" "$data/built" "$(feed_of "$other")" "$(feed_of "$country")" "$outlines" "$data/link-$other" > "$work/link-output-$other.txt"
        tail -1 "$work/link-output-$other.txt"
      done ;;
    walking)     # the country's walking tables, and what crosses each of its borders
      # train stations at the point that suits their platforms (a strip along the border alone has none: positions stay)
      python3 -I walking/station_points.py "$work/walk_graph" "$data/built/stations.raw.bin" "$data/built/stations.walk.bin"
      graphs=""; stations=""
      for other in $partners; do
        [ ! -e "$data/link-$other/link-stations.bin" ] || { [ ! -e "$(graph_of "$other")" ] || graphs=$graphs,$(graph_of "$other"); stations="$stations $(built_of "$other")/stations.raw.bin"; }
      done
      graphs=$graphs${THIRD_GRAPHS:+,$THIRD_GRAPHS}          # link_pair.sh: the paths of third countries, which a walk between the two may cross
      # MERGE_MARGIN: degrees around the country's own paths; more across the sea, see link_pair.sh. A country without a graph here (Germany beside a country it does not touch) adds no paths, only stops
      if [ -n "$graphs" ]; then python3 -I walking/merge_walk_graphs.py "$work/walk_graph" "${graphs#,}" "${MERGE_MARGIN:-0.35}" "$work/joint_graph"
      else rm -rf "$work/joint_graph"; cp -r "$work/walk_graph" "$work/joint_graph"; fi
      python3 -I walking/add_terminals.py passages "$work/joint_graph" countries/terminals.json
      # where the walks of the tiles start, as each country's own build has chosen it (rebuild_walks.sh); a strip has no houses to choose by
      starts=""
      for one in $partners $([ ! -e "$work/walk_graph/strip_only" ] || echo "$country"); do
        [ ! -e "country-data/$one/built/tile-starts.bin" ] || starts="$starts country-data/$one/built/tile-starts.bin"
      done
      python3 -I walking/tile_starts.py unpack "$work/joint_graph" $starts
      if [ ! -e "$work/walk_graph/strip_only" ]; then    # a country delivered finished keeps its own tiles and walks (walking/unpack_country.py)
      python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$work/land.geojson" "$work/tiles" "$work/tiles_on_land" "$data/built/stations.raw.bin" $stations
      rm -rf "$work/walk" "$work"/walk-*          # part files of an earlier, larger build must not stay behind
      else rm -rf "$work/walk/joint" "$work/walk/ticket" "$work"/walk-*
      fi
      mkdir -p "$work/walk/own"
      for other in $partners; do
        [ -e "$data/link-$other/link-stations.bin" ] || continue
        mkdir -p "$(walk_of "$other")"
        [ "$other" = germany ] || ln -sfn "$(realpath "$work/walk/own")" "$(walk_of "$other")/own"
        python3 -I walking/link_walking.py prepare $(files_of "$other")
        if [ ! -e "$work/walk/own/station_footpaths.bin" ]; then
          walking/target/release/build_walking_tables "$work/joint_graph" "$work/tiles_on_land/tiles.bin" "$(walk_of "$other")/own_stations.bin" "$work/walk/own" $(setting "value.get('walking_options', '')")
          rm -rf "$work/missing_stops"
          WALK_OPTIONS="$(setting "value.get('walking_options', '')")" STATIONS="$(walk_of "$other")/own_stations.bin" walking/missing_stops.sh "$data/built" "$work/joint_graph" "$work/tiles_on_land/tiles.bin" "$work/walk/own" "$work/tiles_on_land/population.bin" "$work/missing_stops"
        fi
        graph=$work/joint_graph; rm -rf "$(walk_of "$other")/joint_graph"
        if [ -n "$lands" ]; then graph=$(walk_of "$other")/joint_graph; python3 -I walking/connect_stops.py "$work/joint_graph" "$(walk_of "$other")/joint_stations.bin" "$lands" "$graph"; fi
        walking/target/release/build_walking_tables "$graph" "$(walk_of "$other")/joint_tiles.bin" "$(walk_of "$other")/joint_stations.bin" "$(walk_of "$other")/joint" $(setting "value.get('walking_options', '')")
        python3 -I walking/link_walking.py finish $(files_of "$other")
        python3 -I walking/add_terminals.py link "$graph" countries/terminals.json "$data/link-$other" "$(built_of "$other")/stations.raw.bin" "$data/built/stations.raw.bin"
      done
      python3 -I walking/add_timetable_walks.py "$data/tiles/footpaths.bin" "$data/built"
      for other in $partners; do         # a stop beside one of the other country takes over the changes on foot which that country's timetable names
        [ -e "$data/link-$other/link-footpaths.bin" ] || continue
        paths=data/$other/tiles/footpaths.bin; [ -e "$paths" ] || paths=country-data/$other/tiles/footpaths.bin
        [ -e "$paths" ] || { echo "$other: no footpaths.bin, no changes on foot taken over"; continue; }
        python3 -I walking/share_timetable_walks.py "$data/link-$other" "$(built_of "$other")" "$paths" "$data/built" "$data/tiles/footpaths.bin"
      done
      # last, because every walk changes what a tile still lacks: the stops that tiles along each border lack. The packed tiles of the other country have to be there (link_pair.sh puts them there)
      for other in $partners; do
        [ -e "$data/link-$other/link-tiles.bin" ] || continue
        if [ ! -e "data/$other/tiles/footpaths.bin" ]; then echo "missing stops along the border with $other: skipped, no data/$other/tiles"; continue; fi
        # stops of one country's file deep inside the other one, beyond the paths of the border strip: walks from the stop beside them
        [ "$other$delivered" = germany ] && first_land=$germany || first_land=data/$other/work/land.geojson
        python3 -I walking/stops_beyond.py "$data/link-$other" "$work/joint_graph" "$(built_of "$other")" "data/$other/tiles" "$first_land" "$data/built" "$data/tiles" "$data/work/land.geojson"
        graph=$work/joint_graph; [ -z "$lands" ] || graph=$(walk_of "$other")/joint_graph
        rm -rf "$work/missing_stops_link"
        WALK_OPTIONS="$(setting "value.get('walking_options', '')")" walking/missing_stops_link.sh "$(built_of "$other")" "data/$other/tiles" "$data/built" "$data/tiles" "$data/link-$other" "$(walk_of "$other")" "$graph" "$work/missing_stops_link" ${lands:+"$lands"}
      done ;;
    ticket)      # the walks to the stations the Deutschlandticket covers; after "walking" and whenever the joining changed
      for other in $partners; do
        [ -e "$data/link-$other/link-tiles.bin" ] || continue
        python3 -I walking/link_walking.py ticket-prepare $(files_of "$other")
        walking/target/release/build_walking_tables "$work/joint_graph" "$(walk_of "$other")/ticket_tiles.bin" "$(walk_of "$other")/ticket_stations.bin" "$(walk_of "$other")/ticket" --ticket-lists
        python3 -I walking/link_walking.py ticket-finish $(files_of "$other")
      done ;;
    *) echo "unknown step $step"; exit 1 ;;
  esac
done
