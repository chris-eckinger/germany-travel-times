#!/bin/bash
# The walks of one country, chosen by line (walking/README.md, "Chosen by line"), in one command:
#
#   walking/walks_by_line.sh <built folder> <walk graph folder> <tiles.bin> <output folder> [options of build_walking_tables ...]
#
# <built folder>  stations(.raw).bin and the four service-day-<kind>(.raw).bin of the country (prep/README.md), as in data/<country>/built or country-data/<country>/built
# <walk graph folder>  from extract_walk_graph (after connect_stops.py, where the country uses it);  <tiles.bin>  the country's tile list, tiles on open water already left out
# Writes own_stations.bin with its .lines beside <output folder> (where pack_own_tables.py looks for it) and the plain tables into it, then checks them.
# Afterwards pack as before: pack_own_tables.py (leaves out walks over the sea) or package_tables.py.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
built=$1; graph=$2; tiles=$3; output=$4; shift 4
if [ ! -e "$here/target/release/station_lines" ] || [ -n "$(find "$here/src" "$here/Cargo.toml" -newer "$here/target/release/station_lines")" ]; then
  (cd "$here" && cargo build --release && touch target/release/station_lines target/release/build_walking_tables)
fi
stations=$built/stations.raw.bin; [ -e "$stations" ] || stations=$built/stations.bin
mkdir -p "$output"
rm -f "$output"/tiles-*.bin          # part files of an earlier, larger build must not stay behind
python3 -I "$here/make_station_input.py" stations "$stations" "$(dirname "$output")/own_stations.bin"
python3 -I "$here/run_measured.py" "$here/target/release/build_walking_tables" "$graph" "$tiles" "$(dirname "$output")/own_stations.bin" "$output" "$@"
python3 -I "$here/check_tables.py" "$output" "$(dirname "$output")/own_stations.bin"
