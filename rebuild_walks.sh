#!/bin/bash
# The walks of a finished country made again from new paths; its timetable, stations and tiles stay as they are in country-data/<country>.
#
#   ./rebuild_walks.sh <country> paths      needs data/<country>/raw/openstreetmap.osm.pbf and data/<country>/raw/heights/ (Copernicus GLO-30, .tif)
#   ./rebuild_walks.sh <country> tables     after "paths" of this country and of every neighbour with a common border
#   then ./link_pair.sh for every link, with KEEP=network
#
# paths:   path network with platforms, slopes, train stations at their platforms (built/stations.walk.bin), border strip.  STRIPS="luxembourg ...": only these strips
# tables:  the lists of tiles and the changes on foot, stops that tiles lack, earlier walks that the new lists lost (timed on the new paths), packed into country-data/<country>/tiles
# main-roads:  after "tables", needs map and heights once more (STEP=main-roads ./rebuild_paths.sh <country> does it all). The paths leave out roads of the class "trunk", often the only
#          road of a valley (Norway, Iceland, Romania). Earlier walks that have no way on the paths, or a much longer one, are timed on a second set with these roads, and the lists
#          are packed again. The second set stays in full/main_roads: once more needs neither map nor heights (./rebuild_walks.sh <country> main-roads)
# empty-tiles: ./rebuild_walks.sh <country> empty-tiles <earlier commit> <result.npz>: looks for any stop for the tiles without a walk; changes nothing in country-data
# One recipe for all countries; those with a coast get the steps against walks over the sea by themselves. Paths beyond a border come from the neighbours' strips.
set -euo pipefail
cd "$(dirname "$0")"
country=$1; step=$2; data=data/$country; work=$data/full; delivery=country-data/$country
[ -e walking/target/release/station_lines ] || (cd walking && cargo build --release)
outline_relation() { python3 -I -c "import json, sys; every = json.load(open('countries.json'))['neighbours']; print(str(every[sys.argv[1]]['outline_relation']).replace('+', ' ') if sys.argv[1] in every else 51477)" "$country"; }
join_neighbours() {          # ways that cross the border and come back; sets graph
    strips=""
    for other in germany $(python3 -I -c "import json, sys; every = json.load(open('countries.json'))['neighbours']; print(*[name for name, one in every.items() if sys.argv[1] in one.get('links', []) or name in every.get(sys.argv[1], {}).get('links', [])])" "$country"); do
      [ "$other" != "$country" ] || continue
      strip=country-data/$other/border-strip.bin; [ "$other" != germany ] || strip=country-data/germany/paths/$country.bin
      # France has three strips instead of one, each for other neighbours
      [ "$other" != france ] || case $country in spain) strip=country-data/france/border-strip-south.bin ;; belgium|luxembourg|germany|netherlands) strip=country-data/france/border-strip-north.bin ;; *) strip=country-data/france/border-strip-ports.bin ;; esac
      [ -e "$strip" ] || [ ! -e "${strip%.bin}.cells" ] || { echo "STOPPED: $strip is missing, make it first (STRIPS=... ./rebuild_paths.sh $other)"; exit 1; }
      [ -e "$strip" ] || continue
      python3 -I walking/border_strip.py unpack "$strip" "$work/strip-$other"; strips=${strips:+$strips,}$work/strip-$other
    done
    graph=$work/walk_graph
    [ -z "$strips" ] || python3 -I walking/only_beyond_border.py "$work/land.geojson" ${strips//,/ }
    if [ -n "$strips" ]; then python3 -I walking/merge_walk_graphs.py "$graph" "$strips" 0.35 "$work/joint_graph"; python3 -I walking/own_starts.py "$work/walk_graph" "$work/joint_graph"; graph=$work/joint_graph; fi
}
over_land() {                # sets graph and options
    # a coast: no walk over the sea. Land is this country and those around it; stops far from a path are linked to it over land, small islands count with their own paths
    options=""
    if [ -n "$(python3 -I -c "import json, sys; print('yes' if len(open(sys.argv[1]).read()) > 1000 else '')" "$work/walk_graph/coastline.json")" ]; then
      options="--island-component-nodes 10"; lands=$work/land.geojson
      for other in germany $(python3 -I -c "import json; print(*json.load(open('countries.json'))['neighbours'])"); do
        [ "$other" != "$country" ] && [ -n "$(ls "country-data/$other"/land.geojson* 2>/dev/null)" ] || continue
        [ -e "data/$other/work/land.geojson" ] || [ -e "data/$other/full/land.geojson" ] || python3 -I walking/unpack_country.py --outline "country-data/$other" "data/$other/full" > /dev/null
        [ ! -e "data/$other/full/land.geojson" ] || lands="$lands data/$other/full/land.geojson"
      done
      python3 -I countries/finland-baltics/land_around.py "$work/land_around.geojson" $lands
      if [ "$(python3 -I -c "import json, sys; print(json.load(open('countries.json'))['neighbours'].get(sys.argv[1], {}).get('wide_water', ''))" "$country")" = True ] && [ "$work" = "$data/full" ]; then
        python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" "$work/land.geojson" "$tiles" "$work/wide" "$data/built/stations.raw.bin" --wide-water; cp "$work/wide/wide-water.geojson" "$tiles/"
      fi
      python3 -I walking/connect_stops.py "$graph" "$work/walk/own_stations.bin" "$work/land_around.geojson" "$work/connected_graph"; graph=$work/connected_graph
      if [ "$country" = sweden ]; then python3 -I countries/sweden/count_island_paths.py "$graph" "$work/land.geojson" "$work/island_graph"; graph=$work/island_graph; options=""; fi
    fi
}
pack_walks() {
    rm -rf "$work/tiles"
    if [ -e "$work/connected_graph" ]; then python3 -I walking/pack_own_tables.py "$tiles" "$work/walk/own" "$work/tiles" "$graph" "$work/land_around.geojson"
    else python3 -I walking/pack_country.py finish "$tiles" "$work/walk/own" "$work/tiles"; fi
    python3 -I walking/keep_earlier_walks.py "$earlier/tiles" "$earlier/built/stations.bin" "$work/tiles" "$data/built/stations.raw.bin" --network "$graph" "$work/walk/own_stations.bin" $options
    python3 -I walking/add_terminals.py own "$graph" countries/terminals.json "$work/tiles/footpaths.bin" "$data/built/stations.raw.bin"
    [ ! -e "$data/built/change-times.bin" ] || python3 -I walking/add_timetable_walks.py "$work/tiles/footpaths.bin" "$data/built"          # Germany has none
    [ -z "$options" ] || python3 -I walking/harbour_walks.py "$work/tiles/footpaths.bin" "$delivery/built" "$work/walk_graph" "$work/walk/own_stations.bin"
    python3 -I walking/tile_starts.py pack "$work/walk/own/tile_starts.bin" "$delivery/built/tile-starts.bin"          # for the links
    for list in "$delivery/tiles"/water-tiles.json; do [ ! -e "$list" ] || cp "$list" "$work/tiles/"; done          # the tiles left out as open water stay the same
    rm -rf "$delivery/tiles"; cp -r "$work/tiles" "$delivery/tiles"
}
case $step in
  paths)
    mkdir -p "$work"
    [ -e "$work/walk_graph/graph.json" ] || MAIN_ROADS="" walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" \
      $(outline_relation)
    python3 -I walking/unpack_country.py --outline "$delivery" "$work"
    [ -n "$(ls "$data"/raw/heights/*.tif 2>/dev/null)" ] || { echo "STOPPED: no heights in $data/raw/heights"; exit 1; }
    python3 -I walking/add_slopes.py "$work/walk_graph" "$data/raw/heights"
    python3 -I prep/unpack_built.py "$delivery/built" "$data/built"
    python3 -I walking/station_points.py "$work/walk_graph" "$data/built/stations.raw.bin" "$data/built/stations.walk.bin"
    # only the positions go into the delivery
    python3 -I - "$data/built/stations.walk.bin" "$delivery/built/stations.walk.bin" <<'PYTHON'
import sys
sys.path.insert(0, "prep")
from container import read_container, write_container
streams = read_container(sys.argv[1])[1]
write_container(sys.argv[2], "walking points", {name: streams[name] for name in ("latitude_e7", "longitude_e7")}, True, station_count=len(streams["latitude_e7"]))
PYTHON
    # the strips for the links and the neighbours, over the same area as before: borders, ports, far stops
    # the strips are not in the repository; the .cells beside them say which area each one covers
    if [ "$country" = germany ]; then areas=$(ls country-data/germany/paths/*.cells); else areas=$(ls "$delivery"/border-strip*.cells "$delivery"/paths/*.cells 2>/dev/null || true); fi
    # the paths around Paris lie in Great Britain's folder, for its coaches, but they come from France's map
    if [ "$country" = great-britain ]; then areas=$(grep -v border-strip-paris <<< "$areas"); elif [ "$country" = france ]; then areas="$areas country-data/great-britain/border-strip-paris.cells"; fi
    for area in $areas; do
      strip=${area%.cells}.bin
      [ -z "${STRIPS:-}" ] || [[ " $STRIPS " == *" $(basename "$strip" .bin) "* ]] || continue
      python3 -I walking/border_strip.py renew "$work/walk_graph" "$area" "$work/strip.bin"; mv "$work/strip.bin" "$strip"
    done ;;
  tables)
    earlier=$work/earlier; rm -rf "$earlier" "$work/unpacked"; mkdir -p "$earlier"
    git archive "${EARLIER:-HEAD}" "$delivery/tiles" "$delivery/built/stations.bin" | tar x -C "$earlier" --strip-components=2          # the version to compare with
    mkdir -p "$work/unpacked"; mv "$earlier/tiles" "$work/unpacked/tiles"; ln -s "$PWD/$work/unpacked/tiles" "$earlier/tiles"
    ln -s "$PWD/$delivery"/land.geojson* "$work/unpacked/"
    python3 -I walking/unpack_country.py "$work/unpacked" "$work/unpacked/work" | tail -1
    join_neighbours
    tiles=$work/unpacked/work/tiles_on_land; rm -rf "$work/walk" "$work/missing" "$work/connected_graph"
    mkdir -p "$work/walk"; python3 -I walking/make_station_input.py stations "$data/built/stations.raw.bin" "$work/walk/own_stations.bin"
    over_land
    python3 -I walking/add_terminals.py passages "$graph" countries/terminals.json
    rm -f "$graph/tile_starts.bin"          # of an earlier run
    walking/walks_by_line.sh "$data/built" "$graph" "$tiles/tiles.bin" "$work/walk/own" --tiles-per-part 400000 $options
    cp "$work/walk/own/tile_starts.bin" "$graph/"          # walks added below start at the same places
    WALK_OPTIONS=$options ROUNDS=${ROUNDS:-${options:+10}} STATIONS=$work/walk/own_stations.bin walking/missing_stops.sh "$data/built" "$graph" "$tiles/tiles.bin" "$work/walk/own" "$tiles/population.bin" "$work/missing"
    pack_walks ;;
  main-roads)
    (cd walking && cargo build --release)          # an older program would not know MAIN_ROADS
    second=$work/main_roads; mkdir -p "$second"
    [ -e "$second/slopes_done" ] || [ -e "$second/ready" ] || { MAIN_ROADS=1 walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$second/walk_graph" $(outline_relation)
      python3 -I walking/add_slopes.py "$second/walk_graph" "$data/raw/heights"; touch "$second/slopes_done"; }
    for name in land.geojson walk unpacked; do ln -sfn "$PWD/$work/$name" "$second/$name"; done
    tiles=$work/unpacked/work/tiles_on_land; earlier=$work/earlier
    if [ ! -e "$second/ready" ]; then work=$second; join_neighbours; over_land; echo "$graph" > "$second/ready"; rm -rf "$second"/strip-*; work=$data/full
    else options=""; [ "$country" = sweden ] || [ ! -e "$work/connected_graph" ] || options="--island-component-nodes 10"; fi
    export SECOND_PATHS=$(cat "$second/ready")
    for graph in "$work"/{island,connected,joint,walk}_graph; do [ ! -e "$graph" ] || break; done
    pack_walks ;;
  empty-tiles)          # stops for tiles without any walk (walking/fill_empty_tiles.py). Needs map and heights and only the second set of paths, none of the steps before; writes <result>
    earlier=${3:?commit with the earlier walks}; result=${4:?file for the result}; second=$work/main_roads
    (cd walking && cargo build --release)
    rm -rf "$second" "$work/unpacked" "$work/walk"; mkdir -p "$second" "$work/unpacked" "$work/walk"
    MAIN_ROADS=1 walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$second/walk_graph" $(outline_relation)
    python3 -I walking/add_slopes.py "$second/walk_graph" "$data/raw/heights"
    ln -s "$PWD/$delivery/tiles" "$work/unpacked/tiles"; ln -s "$PWD/$delivery"/land.geojson* "$work/unpacked/"
    python3 -I walking/unpack_country.py --outline "$delivery" "$work"
    python3 -I walking/unpack_country.py "$work/unpacked" "$work/unpacked/work" | tail -1
    python3 -I prep/unpack_built.py "$delivery/built" "$data/built"; cp "$delivery/built/stations.walk.bin" "$data/built/stations.walk.bin"; touch "$data/built/stations.walk.bin"
    python3 -I walking/make_station_input.py stations "$data/built/stations.raw.bin" "$work/walk/own_stations.bin"
    tiles=$work/unpacked/work/tiles_on_land
    ln -sfn "$PWD/$second/walk_graph" "$work/walk_graph"; ln -sfn "$PWD/$work/land.geojson" "$second/land.geojson"; ln -sfn "$PWD/$work/walk" "$second/walk"
    if [ "$(python3 -I -c "import json, sys; print(json.load(open('countries.json'))['neighbours'].get(sys.argv[1], {}).get('wide_water', ''))" "$country")" = True ]; then
      python3 -I walking/leave_out_water.py "$data/raw/openstreetmap.osm.pbf" "$second/walk_graph" "$work/land.geojson" "$tiles" "$work/wide" "$data/built/stations.raw.bin" --wide-water; cp "$work/wide/wide-water.geojson" "$tiles/"
    fi
    work=$second; join_neighbours; over_land; echo "$graph" > "$second/ready"; rm -rf "$second"/strip-*; work=$data/full
    [ -e "$second/land_around.geojson" ] || cp "$work/land.geojson" "$second/land_around.geojson"
    python3 -I walking/fill_empty_tiles.py find "$country" "$earlier" "$result" $options ;;
  *) echo "unknown step $step"; exit 1 ;;
esac
