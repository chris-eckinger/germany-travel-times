#!/bin/bash
# Joins Great Britain with Ireland (ships and the coach that uses them): data/great-britain/link-ireland. Both must be built.
# The paths come from the two border strips, which hold everything within 25 km of the ports. No walk leads from one island to the other,
# so nothing more is needed; the tiles and walks of the two countries stay as they are.
set -euo pipefail
cd "$(dirname "$0")/../.."
ie=data/ireland; gb=data/great-britain; join=$gb/work/joining; link=$gb/link-ireland
python3 -I prep/link_countries.py ireland great-britain $ie/built $gb/built - - ireland=$ie/work/land.geojson,great-britain=$gb/work/land.geojson $link
rm -rf $join; mkdir -p $join/walk/joint $join/tiles
python3 -I walking/border_strip.py unpack $gb/built/border-strip.bin $join/walk_graph
python3 -I walking/border_strip.py unpack $ie/built/border-strip.bin $join/ireland_graph
touch $join/walk_graph/strip_only
python3 -I walking/merge_walk_graphs.py $join/walk_graph $join/ireland_graph 4 $join/joint_graph
ln -s "$(realpath $gb/work/walk)" $join/walk/own
files="$ie/built/stations.raw.bin $gb/built/stations.raw.bin $link $gb/work/tiles_on_land $ie/work/tiles_on_land/tiles.bin $ie/work/walk $join/walk $ie/work/land.geojson $join/tiles"
python3 -I walking/link_walking.py prepare $files
walking/target/release/build_walking_tables $join/joint_graph $join/walk/joint_tiles.bin $join/walk/joint_stations.bin $join/walk/joint --island-component-nodes 10
python3 -I walking/link_walking.py finish $files       # its own copy of Great Britain's tables, in $join/tiles, is not used
rm -r $join/tiles
