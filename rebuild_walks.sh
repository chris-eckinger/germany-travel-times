#!/bin/bash
# The walks of a finished country made again from new paths; its timetable, stations and tiles stay as they are in country-data/<country>.
#
#   ./rebuild_walks.sh <country> paths      needs data/<country>/raw/openstreetmap.osm.pbf and data/<country>/raw/heights/ (Copernicus GLO-30, .tif)
#   ./rebuild_walks.sh <country> tables     after "paths" of this country and of every neighbour with a common border
#   then ./link_pair.sh for every link, with KEEP=network
#
# paths:   path network with platforms, slopes, train stations at their platforms (built/stations.walk.bin), border strip.  STRIPS="lithuania ...": only these of Germany's strips
# tables:  the lists of tiles and the changes on foot, stops that tiles lack, earlier walks that the new lists lost (timed on the new paths), packed into country-data/<country>/tiles
# Works for countries without sea. Those with "sea_border" or "walking_options" in countries.json need the recipe of their own build (island paths, walks over the sea): it stops there.
set -euo pipefail
cd "$(dirname "$0")"
country=$1; step=$2; data=data/$country; work=$data/full; delivery=country-data/$country
[ -e walking/target/release/station_lines ] || (cd walking && cargo build --release)
case $step in
  paths)
    mkdir -p "$work"
    [ -e "$work/walk_graph/graph.json" ] || walking/target/release/extract_walk_graph "$data/raw/openstreetmap.osm.pbf" "$work/walk_graph" \
      $(python3 -I -c "import json, sys; every = json.load(open('countries.json'))['neighbours']; print(str(every[sys.argv[1]]['outline_relation']).replace('+', ' ') if sys.argv[1] in every else 51477)" "$country")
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
    if [ "$country" = germany ]; then
      for other in ${STRIPS:-$(ls country-data/germany/paths | sed 's/\.bin$//')}; do
        land=country-data/$other/land.geojson; [ -e "$land" ] || land=$land.gz
        python3 -I walking/border_strips_of_first.py "$work/walk_graph" "$work/land.geojson" country-data/germany/paths "$other=$land=country-data/$other/built/stations.bin"
      done
    else
      python3 -I walking/border_strip.py pack "$work/walk_graph" "$work/land.geojson" "$delivery/border-strip.bin" ${PORTS:-}
    fi ;;
  tables)
    python3 -I - "$country" <<'PYTHON'
import json, sys
one = json.load(open("countries.json"))["neighbours"].get(sys.argv[1], {})
if one.get("sea_border") or one.get("walking_options"): sys.exit(f"STOPPED: {sys.argv[1]} has a coast, take the walking step of its own build")
PYTHON
    earlier=$work/earlier; rm -rf "$earlier" "$work/unpacked"; mkdir -p "$earlier"
    git archive "${EARLIER:-HEAD}" "$delivery/tiles" "$delivery/built/stations.bin" | tar x -C "$earlier" --strip-components=2          # the version to compare with
    mkdir -p "$work/unpacked"; mv "$earlier/tiles" "$work/unpacked/tiles"; ln -s "$PWD/$work/unpacked/tiles" "$earlier/tiles"
    ln -s "$PWD/$delivery"/land.geojson* "$work/unpacked/"
    python3 -I walking/unpack_country.py "$work/unpacked" "$work/unpacked/work" | tail -1
    # ways that cross the border and come back
    strips=""
    for other in germany $(python3 -I -c "import json, sys; every = json.load(open('countries.json'))['neighbours']; print(*[name for name, one in every.items() if sys.argv[1] in one.get('links', []) or name in every.get(sys.argv[1], {}).get('links', [])])" "$country"); do
      [ "$other" != "$country" ] || continue
      strip=country-data/$other/border-strip.bin; [ "$other" != germany ] || strip=country-data/germany/paths/$country.bin
      [ -e "$strip" ] || continue
      python3 -I walking/border_strip.py unpack "$strip" "$work/strip-$other"; strips=${strips:+$strips,}$work/strip-$other
    done
    graph=$work/walk_graph
    if [ -n "$strips" ]; then python3 -I walking/merge_walk_graphs.py "$graph" "$strips" 0.35 "$work/joint_graph"; graph=$work/joint_graph; fi
    python3 -I walking/add_terminals.py passages "$graph" countries/terminals.json
    tiles=$work/unpacked/work/tiles_on_land; rm -rf "$work/walk" "$work/missing"
    walking/walks_by_line.sh "$data/built" "$graph" "$tiles/tiles.bin" "$work/walk/own" --tiles-per-part 400000
    STATIONS=$work/walk/own_stations.bin walking/missing_stops.sh "$data/built" "$graph" "$tiles/tiles.bin" "$work/walk/own" "$tiles/population.bin" "$work/missing"
    rm -rf "$work/tiles"; python3 -I walking/pack_country.py finish "$tiles" "$work/walk/own" "$work/tiles"
    python3 -I walking/keep_earlier_walks.py "$earlier/tiles" "$earlier/built/stations.bin" "$work/tiles" "$data/built/stations.raw.bin" --network "$graph" "$work/walk/own_stations.bin"
    python3 -I walking/add_timetable_walks.py "$work/tiles/footpaths.bin" "$data/built"
    rm -rf "$delivery/tiles"; cp -r "$work/tiles" "$delivery/tiles" ;;
  *) echo "unknown step $step"; exit 1 ;;
esac
