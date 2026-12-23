#!/bin/bash
# Takes the walks from tiles to stations that can never be of use out of a finished site, in one command:
#
#   trials/useless-walks/thin_site.sh <site folder> <empty work folder>
#
# The last step on tiles, footpaths, days, links, groups and sets: after package_site.py and package_countries.py, before anything that is worked out
# from the tile files (ready-made lists, region files). Always starts from the full lists: when days or links change, package again, then thin again.
# Needs g++, node, Python 3 with numpy, and memory for all days at once.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); site=$1; work=$2; mkdir -p "$work"
if grep -q '"useless_walks_left_out"' "$site/manifest.json"; then echo "STOPPED: this site was thinned before. Package it again first."; exit 1; fi
g++ -O3 -fopenmp -o "$work/useless_walks" "$here/useless_walks.cpp"
node --max-old-space-size=11000 "$here/export_network.mjs" "$site" "$work"
python3 -I "$here/walk_lists.py" gather "$site" "$work"
"$work/useless_walks" "$work" "$work/keep.bin" weekday friday saturday sunday
python3 -I "$here/walk_lists.py" rewrite "$site" "$work"
