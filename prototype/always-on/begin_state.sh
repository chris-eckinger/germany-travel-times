#!/bin/bash
# The first step for new timetables, on one machine, before several machines search for the rides of the shared table (share_marks.sh):
#   ./begin_state.sh <new work folder> <country-data folder> <old dump folder> <old cut> <new cut>
# 1. takes the old region files out of docs/   2. marks the D-Ticket (prep/ticket_abroad.py; skipped where countries.json says it is done)
# 3. leaves out the walks that can never be of use (trials/useless-walks; skipped where it is done)   4. exports stations, walks and the weekday   5. carries the old cut over (extend_cut.py) and writes it as share_marks.sh and prepare.sh want it.
# docs/ of this checkout must hold the finished, packaged site with every link, and is changed in place: commit it afterwards, with the new cut.
# old dump folder: <work folder>/europe of the last prepare.sh. old cut: its part_b.i4, or a packed one (regions-20-countries.bin).
# PYTHON: a Python with numpy, scipy, shapely and pymetis (python3).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); [ $# = 5 ] || { sed -n 2,10p "$0"; exit 2; }
root=$(cd "$here/../.." && pwd); docs=$root/docs; python=${PYTHON:-python3}; [ ! -e "$1" ] || { echo "$1 is there already"; exit 2; }
mkdir -p "$1"; work=$(cd "$1" && pwd); data=$(realpath "$2"); old=$(realpath "$3"); cut=$(realpath "$4"); new=$(realpath -m "$5"); say() { echo "$(date +%H:%M:%S) $*"; }
"$python" -c "import numpy, scipy, shapely, pymetis"
rm -f "$docs"/regions.json "$docs"/regions-set-*.json "$docs"/data/regions-*
if "$python" -I -c 'import json, sys; sys.exit(json.load(open(sys.argv[1])).get("ticket_abroad") != "all")' "$docs/countries.json"; then say "the D-Ticket is marked already"
else say "D-Ticket"; "$python" "$root/prep/ticket_abroad.py" "$docs" "$data" > "$work/ticket.log" 2>&1 || { tail -5 "$work/ticket.log"; exit 1; }; fi
if grep -q '"useless_walks_left_out"' "$docs/manifest.json"; then say "the walks that can never be of use are out already"
else say "walks that can never be of use"; "$root/trials/useless-walks/thin_site.sh" "$docs" "$work/thin" > "$work/thin.log" 2>&1 || { tail -5 "$work/thin.log"; exit 1; }; tail -2 "$work/thin.log"; rm -rf "$work/thin"; fi
say "export"; mkdir "$work/europe"; node --max-old-space-size=9000 "$here/dump.mjs" "$work/europe" base,weekday all > "$work/export.log" 2>&1 || { head -12 "$work/export.log"; exit 1; }
"$python" -I "$here/hop_dep.py" "$work/europe" weekday
say "cut"
"$python" -I - "$cut" "$work/old.i4" <<'UNPACK'
import sys, zlib, numpy as np
raw = open(sys.argv[1], "rb").read()
(np.frombuffer(zlib.decompress(raw), "u1").astype("<i4") if raw[:1] == b"\x78" else np.frombuffer(raw, "<i4")).tofile(sys.argv[2])
UNPACK
"$python" -I "$here/extend_cut.py" "$old" "$work/old.i4" "$work/europe" "$work/new.i4"
"$python" -I - "$work/new.i4" "$new" "$work/europe" <<'PACK'
import json, sys, zlib, numpy as np
part = np.fromfile(sys.argv[1], "<i4"); assert part.max() < 256 and len(part) == json.load(open(sys.argv[3] + "/meta.json"))["stationCount"]
open(sys.argv[2], "wb").write(zlib.compress(part.astype("u1").tobytes(), 9))
PACK
say "done: $new"
