#!/bin/sh
# Door to door for the 948 Frankfurt tiles on the real data (TECHNICAL-NOTES 8, step 1, check 4): every tile as the place,
# direction "to the place", Monday-Thursday, from every other Frankfurt tile, with three processes side by side.
# Usage: sh checks/frankfurt_matrix.sh [NAME, default "full"] [STEP between places, default 1] [extra options for engine/build/tile_matrix]
#   Environment: TILES and FOOTPATHS name other container files than the walking tables of data/walking/frankfurt.
# Writes checks/build/frankfurt/NAME-part-0|1|2.* (see engine/tile_matrix.c for the files); about 20 minutes for all 948 places.
set -e
cd "$(dirname "$0")/.."
name=${1:-full}; step=${2:-1}; [ $# -gt 0 ] && shift; [ $# -gt 0 ] && shift
native=data/built/native
tiles=${TILES:-data/walking/frankfurt/containers/tiles-000.raw.bin}
footpaths=${FOOTPATHS:-data/walking/frankfurt/containers/footpaths.raw.bin}
mkdir -p checks/build/frankfurt
for part in 0 1 2; do
    engine/build/tile_matrix --footpaths "$footpaths" --yesterday $native/service-day-weekday.raw.bin --today $native/service-day-weekday.raw.bin \
        --tomorrow $native/service-day-weekday.raw.bin --tiles "$tiles" --direction to --first $((part * step)) --step $((3 * step)) \
        --out checks/build/frankfurt/$name-part-$part "$@" > checks/build/frankfurt/$name-part-$part.log 2>&1 &
done
wait
tail -n 1 checks/build/frankfurt/$name-part-0.log checks/build/frankfurt/$name-part-1.log checks/build/frankfurt/$name-part-2.log
