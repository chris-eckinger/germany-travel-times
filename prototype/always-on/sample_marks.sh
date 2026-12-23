#!/bin/bash
# A stand-in for MARKS_COMMAND of prepare.sh: finds the rides of the shared table from sample journeys. Weekday, all connections only.
# Good for a trial; the more samples the better. SAMPLES: calculations per region and direction (3), PROCESSES: side by side (4), SEED.
set -euo pipefail
[ $# = 4 ] && [ "$4" = weekday ] || { echo "only for weekday, all connections"; exit 1; }
here=$(cd "$(dirname "$0")" && pwd); build=$(mktemp -d "$1/samples.XXXX"); trap 'rm -rf "$build"' EXIT
cp "$here"/*.{c,h,inc,patch} "$build"/; cd "$build"; cp "$here/../../engine/engine.c" engp.c; patch -s engp.c trace.patch
gcc -O3 -march=native -w -o sample2 sample2.c; gcc -O2 -w -o savemarks savemarks.c
./sample2 "$1" "$(basename "$2")" weekday weekday weekday "${SAMPLES:-3}" "${SEED:-1}" "$1/used-weekday" "${PROCESSES:-4}"
./savemarks "$1" weekday weekday weekday x x x x x used-weekday
[ "$1" = "$3" ] || mv "$1/marks-weekday" "$3"/
