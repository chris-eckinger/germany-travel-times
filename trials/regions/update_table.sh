#!/bin/bash
# The shared table for newer timetables, calculating only the regions in which something has changed. The result is as exact as a full run.
# Usage: trials/regions/update_table.sh <old dump folder> <old cut> <new dump folder> <store> <new, empty output folder> [weekday friday saturday sunday] [all|ticket|both]
# Old dump folder: base files are enough (meta.json, lat.f8, lon.f8). Cuts: int32 per station. The new cut is written to <output folder>/part_b.i4 and has to be used for the region files.
# Store: the folder given as KEEP_REGIONS when the old table was made. If it is empty or fits nowhere, this is a full run. To force one, take an empty store.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); [ $# -ge 5 ] || { sed -n 2,6p "$0"; exit 2; }
old=$1 cut=$2 new=$3 store=$4 output=$5; shift 5; mkdir -p "$output"
ls "$output"/marks-* > /dev/null 2>&1 && { echo "$output holds marks already: take a new folder"; exit 2; }
"${PYTHON:-python3}" -W ignore -I "$here/extend_cut.py" "$old" "$cut" "$new" "$output/part_b.i4"
KEEP_REGIONS=$store "$here/shared_table.sh" "$new" "$output/part_b.i4" "$output" "$@"
