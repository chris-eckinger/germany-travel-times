#!/bin/bash
# In a cloud session start it as a background task of the session itself: with nohup or setsid the machine may be put to sleep while nothing else runs.
# One machine's share of the longest step (the rides of the shared table), so that several machines can do it side by side:
#   ./share_marks.sh <new work folder> <cut, e.g. regions-19-countries.bin> <result folder> <kind of day> ...
# All machines need the same docs/ and the same cut. The result, marks-<kind>[-ticket].from-<kinds done here>.zz, also holds rides of the days beside it.
# Then, on one machine: python3 merge_marks.py <work folder of prepare.sh>/europe <result folder> ... and prepare.sh with REGIONS=<the cut>.
# PYTHON: a Python with numpy.   TICKETS=all leaves the D-Ticket out, TICKETS=ticket does only the D-Ticket (a few minutes: good for trying out a machine).
# SEED=<result folder>: starts from marks made earlier for the same docs/ and cut; what they hold stays in the table and only what is missing is added.
# Needs node, g++ and a processor with AVX-512 (grep -c avx512f /proc/cpuinfo).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); [ $# -ge 4 ] || { sed -n 3,10p "$0"; exit 2; }
mkdir -p "$1/europe" "$3"; dump=$(cd "$1/europe" && pwd); cut=$(realpath "$2"); result=$(cd "$3" && pwd); shift 3; python=${PYTHON:-python3}; begin=$SECONDS
declare -A window=([weekday]=weekday [friday]="weekday friday saturday" [saturday]="friday saturday sunday" [sunday]="saturday sunday weekday")
needed=$(for kind in "$@"; do printf '%s\n' ${window[$kind]:?unknown kind of day}; done | sort -u)
grep -q avx512f /proc/cpuinfo || { echo "this processor has no AVX-512"; exit 1; }; "$python" -c "import numpy"; command -v node g++ > /dev/null
say() { echo "$(date +%H:%M:%S) $*"; }
# After an interruption the same command goes on: what is done is not done again.
order="$(sha256sum < "$cut" | cut -c1-16) $* ${TICKETS:-both}"; [ ! -f "$dump/../order" ] || [ "$(cat "$dump/../order")" = "$order" ] || { echo "the work folder was begun for something else: take a new one"; exit 2; }; echo "$order" > "$dump/../order"
if [ ! -f "$dump/../done-export" ]; then
say "timetables: $(echo $needed)"; first=base,
for kind in $needed; do node --max-old-space-size=9000 "$here/dump.mjs" "$dump" "$first$kind" all > "$dump/../export-$kind.log"; first=""
  [ "${TICKETS:-}" = all ] || node --max-old-space-size=9000 "$here/dump.mjs" "$dump" "$kind" deutschlandticket > "$dump/../export-$kind-ticket.log"; done
"$python" -I "$here/take_cut.py" "$cut" "$dump"; touch "$dump/../done-export"
fi
if [ -n "${SEED:-}" ] && [ ! -f "$dump/../done-seed" ]; then "$python" -I - "$dump" "$SEED" <<'SEEDS'
import glob, os, sys, zlib, numpy as np
dump, seed = sys.argv[1:3]
for kind in ("weekday", "friday", "saturday", "sunday"):
    for ticket in ("", "-ticket"):
        files = glob.glob(f"{seed}/marks-{kind}{ticket}.from-*.zz"); flags = f"{dump}/{kind}{ticket}/hop_flags.Uint8Array"
        if not files or not os.path.exists(flags): continue
        marks = np.max([np.frombuffer(zlib.decompress(open(file, "rb").read()), "u1") for file in files], axis=0)
        if len(marks) != os.path.getsize(flags): raise SystemExit(f"{seed}: marks-{kind}{ticket} were made from other timetables")
        marks.tofile(f"{dump}/marks-{kind}{ticket}"); print(f"start with marks-{kind}{ticket}: {int((marks > 0).sum())} rides", flush=True)
SEEDS
touch "$dump/../done-seed"; fi
for kind in "$@"; do for ticket in $(case ${TICKETS:-both} in all) echo all;; ticket) echo ticket;; both) echo all ticket;; esac); do
  [ ! -f "$dump/../done-$kind-$ticket" ] || continue
  say "shared table: $kind, $ticket"
  "$here/../../trials/regions/shared_table.sh" "$dump" "$dump/part_b.i4" "$dump" "$kind" "$ticket" >> "$dump/../marks.log" 2>&1 || { tail -5 "$dump/../marks.log"; exit 1; }
  touch "$dump/../done-$kind-$ticket"
done; done
"$python" -I "$here/merge_marks.py" --pack "$dump" "$result" "$(IFS=-; echo "$*")"
say "done after $((SECONDS - begin)) s"; ls -l "$result"
