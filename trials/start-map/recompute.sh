#!/bin/bash
# The start map for a new state of the timetables: recompute.sh SITE INDEX COUNTRIES WORK [first n destinations, for a trial]
# SITE: a checkout with prototype/always-on and the built docs/ (all countries joined). INDEX: index.json of the page's region folder made from the same tiles. WORK: an empty folder.
# PYTHON: a Python with numpy. Disk in WORK: about 2 GB. The export runs first, alone, with a heap of up to 9 GB; then three processes calculate. Result: WORK/start-map.bin for prototype/add_start_map.py.
set -e
here=$(cd "$(dirname "$0")" && pwd); site=$(realpath "$1"); index=$(realpath "$2"); countries=$3; mkdir -p "$4"; work=$(realpath "$4"); py="${PYTHON:-python3} -I"; tools=$site/prototype/always-on; dump=${DUMP:-$work/dump}
if [ ! -e "$dump/weekday/hop_dep.i4" ]; then node --max-old-space-size=9000 "$tools/dump.mjs" "$dump" base,weekday all; $py "$tools/hop_dep.py" "$dump" weekday; fi
[ -e "$dump/part_b.i4" ] || $py -c "import os,sys;d=sys.argv[1];n=os.path.getsize(d+'/canonical.i4');open(d+'/part_b.i4','wb').write(bytes(n))" "$dump"     # the program reads a region per station; it plays no part in the full search
mkdir -p "$work/build"; cp "$tools"/common.h "$tools"/*.inc "$work/build/" 2>/dev/null || true; $py "$tools/wide_engine.py" "$site/engine/engine.c" "$work/build/engine_wide.c"; cp "$here/times_to_destinations.c" "$work/build/"
(cd "$work/build" && gcc -O3 -march=native -w -o times times_to_destinations.c -lm)
$py "$here/prepare.py" "$dump" "$index" "$work" $5
rm -f "$work"/r.?; pids=(); for i in 0 1 2; do FULLONLY=1 TOONLY=1 "$work/build/times" "$dump" "$dump/weekday" "$work/large.tiles" "$work/dest.places" "$work/r" $i 3 2> "$work/log.$i" & pids+=($!); done; for p in "${pids[@]}"; do wait $p; done
$py "$here/average.py" "$work"; $py "$here/make_file.py" "$work" "$index" "$countries" "$work/start-map.bin"
