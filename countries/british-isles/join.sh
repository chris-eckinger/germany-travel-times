#!/bin/bash
# Joins Great Britain with a country across the sea: data/great-britain/link-<first>. The first stands before it in countries.json.
#   countries/british-isles/join.sh [ireland|france]          without a name: ireland
# ireland: ships, and the coach that uses them. france: Eurostar and ships (France's file), coaches (Great Britain's file).
# What is not built here (data/<country>) is unpacked from country-data; France always, from the newest delivery: a link holds only for the
# days it was made from. Raw files are not needed. About 5 GB of memory, four minutes for France.
# The paths come from the border strips (25 km around the ports; for France also the border with Belgium with Lille, and Paris, where the
# coaches stop). No walk leads over the sea, so nothing more is needed; the tiles and walks of the two countries stay as they are.
set -euo pipefail
cd "$(dirname "$0")/../.."
first=${1:-ireland}; one=data/$first; gb=data/great-britain; join=$gb/work/joining-$first; link=$gb/link-$first; strips=$join/strips
[ -e walking/target/release/build_walking_tables ] || (cd walking && cargo build --release)
rm -rf "$join"; mkdir -p "$join/walk/joint" "$join/tiles" "$strips"
unpack() { python3 -I walking/border_strip.py unpack "$1" "$2"; }
deliver() {       # <country> <its border strip>: built/ and work/ as after a build
  python3 -I prep/unpack_built.py country-data/$1/built data/$1/built
  python3 -I walking/unpack_country.py country-data/$1 data/$1/work "$2"
  [ -e data/$1/work/land.geojson ] || python3 -I walking/unpack_country.py --outline country-data/$1 data/$1/work
}
[ -e $gb/work/tiles_on_land ] || deliver great-britain border-strip.bin
if [ "$first" = france ]; then
  rm -rf $one/built $one/work
  deliver france border-strip-ports.bin
  graphs=$one/work/walk_graph,$strips/north,$strips/paris
  unpack country-data/france/border-strip-north.bin $strips/north
  unpack country-data/great-britain/border-strip-paris.bin $strips/paris
else
  [ -e $one/work/tiles_on_land ] || deliver "$first" border-strip.bin
  graphs=$strips/$first
  unpack country-data/$first/border-strip.bin "$graphs"
fi
python3 -I prep/link_countries.py "$first" great-britain $one/built $gb/built - - "$first=$one/work/land.geojson,great-britain=$gb/work/land.geojson" "$link"
unpack country-data/great-britain/border-strip.bin "$join/walk_graph"
touch "$join/walk_graph/strip_only"
python3 -I walking/merge_walk_graphs.py "$join/walk_graph" "$graphs" 4 "$join/joint_graph"
own_walks() { [ -e data/$1/work/walk/own ] && echo data/$1/work/walk/own || echo data/$1/work/walk; }        # unpacked, or built here
ln -s "$(realpath "$(own_walks great-britain)")" "$join/walk/own"
own=$(own_walks "$first")
lands=$one/work/land.geojson,$gb/work/land.geojson       # no walk of the link may lead over the sea
files="$one/built/stations.raw.bin $gb/built/stations.raw.bin $link $gb/work/tiles_on_land $one/work/tiles_on_land/tiles.bin $own $join/walk $one/work/land.geojson $join/tiles $lands"
python3 -I walking/link_walking.py prepare $files
walking/target/release/build_walking_tables "$join/joint_graph" "$join/walk/joint_tiles.bin" "$join/walk/joint_stations.bin" "$join/walk/joint" --island-component-nodes 10
python3 -I walking/link_walking.py finish $files       # its own copy of Great Britain's tables, in $join/tiles, is not used
# at some ports no stop is within the 500 m of an ordinary footpath (Poole): walks from the ship to the stops around it
[ "$first" = ireland ] || python3 -I walking/add_terminals.py link "$join/joint_graph" countries/terminals.json "$link" $one/built/stations.raw.bin $gb/built/stations.raw.bin
rm -r "$join/tiles" "$strips"
