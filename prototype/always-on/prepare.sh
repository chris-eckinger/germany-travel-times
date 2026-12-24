#!/bin/bash
# The timetables of a site cut into regions, in one unattended run:
#   ./prepare.sh <work folder> <site folder> [kinds of day, e.g. weekday,saturday] [tickets: all or all,deutschlandticket]
# 1. exports the timetables as the page joins them (from docs/)   2. cuts the network into regions   3. finds the rides of the shared table
# 4. writes the files   5. compares with today's search at the places of CHECK_PLACES   6. only then puts the files into the site folder.
# 7. makes the files of the additional sets of the site (Paris and Lyon), which stay apart from the others.
# The timetables come from docs/ of the checkout this script lies in, not from the site folder: both must hold the same data (the start checks manifest.json).
# A step that is done is not done again in the same work folder, unless its programs changed; for new timetables take a new folder.
# Settings (environment):
#   MARKS_COMMAND   finds the rides of step 3; called once as: <command> <dump folder> <regions file, int32 per station> <output folder> <kind of day> ...
#                   and has to write marks-<kind> (and marks-<kind>-ticket where the dump has the D-Ticket), one byte per ride in the order of the export.
#                   All kinds in one call, since a Saturday is also the day after a Friday.
#                   Without it: trials/regions/shared_table.sh of this repository if it is there and the marks are not in <work folder>/europe already.
#   MARKS           result folders of share_marks.sh (full paths, separated by spaces): step 3 then only puts these together. Needs the same cut in REGIONS
#   PYTHON          a Python with numpy, scipy and pymetis (python3)
#   REGIONS         a cut made earlier (as regions-weekday-17-countries.bin), taken instead of step 2; it must have as many stations
#   REGION_RIDES    rides a day per region aimed at (1500000)
#   LARGEST_SHARE   most hourly values in percent that may have another colour (0.001); values quicker than today's search always stop the run
#   COMPARE_LAST    yes: steps 6 and 7 come before the comparison, so that others can go on with the files; they may be published only once it has passed
#   COMPARE_KINDS   compares only these kinds of day (e.g. friday or weekday,sunday), so that several machines with the same MARKS and REGIONS share the comparison
#   CHECK_PLACES    a file with lines "name latitude longitude" (check_places.txt)
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); [ $# -ge 2 ] || { sed -n 2,21p "$0"; exit 2; }
mkdir -p "$1"; work=$(cd "$1" && pwd); site=$(cd "$2" && pwd); kinds=${3:-weekday}; tickets=${4:-all}; python=${PYTHON:-python3}
[ -f "$here/../../web/regions.js" ] || { echo "web/regions.js is missing in this checkout"; exit 2; }
cmp -s "$here/../../docs/manifest.json" "$site/manifest.json" || { echo "$site does not hold the same timetables as docs/ of this checkout"; exit 2; }
dump=$work/europe; lab=$work/lab; new=$work/files; mkdir -p "$dump" "$lab" "$new"
say() { echo "$(date +%H:%M:%S) $*"; }
step() { local name=$1; shift; if [ -f "$work/done-$name" ]; then say "$name: done before"; return; fi; say "$name"; local begin=$SECONDS code
  set +e; ( set -e; "$@" ) > "$work/$name.log" 2>&1; code=$?; set -e      # not with "||": that would let a step run on after an error
  if [ $code != 0 ]; then say "$name FAILED, see $work/$name.log"; tail -n 5 "$work/$name.log"; exit 1; fi; echo $((SECONDS - begin)) > "$work/done-$name"; say "$name: $((SECONDS - begin)) s"; }
numbers() { local list="" kind; for kind in ${1//,/ }; do case $kind in weekday) list+=" 0,0,0";; friday) list+=" 0,1,2";; saturday) list+=" 1,2,3";; sunday) list+=" 2,3,0";; *) echo "unknown kind of day $kind" >&2; exit 2;; esac; done; echo $list; }
# The other days read the tables of their neighbours; the files are written for the weekday alone or for all four.
tables() { [ "$1" = weekday ] && echo weekday || echo weekday friday saturday sunday; }
needed=$(tables "$kinds"); searches=$(numbers "${COMPARE_KINDS:-$kinds}")
wanted="$kinds $tickets"; [ ! -f "$work/wanted" ] || [ "$(cat "$work/wanted")" = "$wanted" ] || { echo "$work was begun for: $(cat "$work/wanted"). Take a new folder."; exit 2; }
echo "$wanted" > "$work/wanted"

programs() {
  cp "$here"/*.{c,h,cpp,mjs,py,inc,patch} "$lab"/; cd "$lab"
  cp "$here/../../engine/engine.c" engq.c; patch -s engq.c seeds.patch; sed -i '/#include "packed.h"/d' engq.c; printf '#include "places.h"\n#include "packed.h"\n' >> engq.c
  clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -mbulk-memory -msimd128 -w -Wl,--no-entry -Wl,--strip-all -o engq.wasm engq.c
  cp "$here/../../engine/engine.c" engine.c; "$python" -I wide_engine.py engine.c engine_wide.c; clang -O3 -w -DENGINE='"engine_wide.c"' -o reference reference.c   # today's search, for the comparison
  g++ -O2 -fopenmp -fpermissive -w -std=c++17 -include array -o build build.cpp -lz
}
export_one() { node --max-old-space-size=9000 "$here/dump.mjs" "$dump" "$1" "$2"; }
export_all() {                                                          # one after the other: each takes several gigabytes
  local first="base" kind; for kind in $needed; do export_one "$first${first:+,}$kind" all; first=""; done
  if [[ $tickets == *deutschlandticket* ]]; then for kind in $needed; do export_one "$kind" deutschlandticket; done; fi
  "$python" -I "$here/hop_dep.py" "$dump" weekday
}
cut_regions() {
  cd "$lab"
  if [ -n "${REGIONS:-}" ]; then "$python" -I "$here/take_cut.py" "$REGIONS" "$dump"
  else "$python" -W ignore -I part2.py b "${REGION_RIDES:-1500000}" 1000 8; fi
}
find_marks() {
  local kind ticket name
  local missing="" exact=$here/../../trials/regions/shared_table.sh
  for kind in $needed; do [ -f "$dump/marks-$kind" ] || missing=yes; done
  if [ -n "${MARKS:-}" ]; then "$python" -I "$here/merge_marks.py" "$dump" $MARKS; missing=""; fi
  if [ -z "${MARKS_COMMAND:-}" ] && [ -n "$missing" ] && [ -f "$exact" ]; then MARKS_COMMAND=$exact; fi
  if [ -n "${MARKS_COMMAND:-}" ]; then $MARKS_COMMAND "$dump" "$dump/part_b.i4" "$dump" $needed; fi
  for ticket in ${tickets//,/ }; do for kind in $needed; do
    name=$dump/marks-$kind; [ "$ticket" = all ] || name+=-ticket
    [ -f "$name" ] || { echo "$name is missing"; exit 1; }
    [ "$(stat -c %s "$name")" = "$(stat -c %s "$dump/$kind/hop_flags.Uint8Array")" ] || { echo "$name does not have one byte per ride"; exit 1; }
  done; done
}
write_files() { cd "$lab"; ./build ../europe part_b.i4 ../files 0; "$python" -I tilesplit.py ../files; }      # build.cpp takes relative folders only
compare() {
  cd "$lab"; local days ticket
  for ticket in ${tickets//,/ }; do for days in $searches; do echo "days $days, $ticket"; LIMIT=${LARGEST_SHARE:-0.001} node --max-old-space-size=9000 compare_large.mjs "$new" "$days" "$([ "$ticket" = all ] && echo 0 || echo 1)" "${CHECK_PLACES:-$here/check_places.txt}" 40; done; done
}
place_files() { node --max-old-space-size=6000 "$here/site_files.mjs" "$new" "$dump" "$site" "$lab/engq.wasm" "$kinds" "$tickets"; }
sets_of_site() {
  cd "$lab"; local key keys days
  keys=$(node -e 'for (const one of JSON.parse(require("fs").readFileSync(process.argv[1])).sets || []) console.log(one.key)' "$site/countries.json"); days=$(echo $needed | tr ' ' ,)
  for key in $keys; do rm -rf "../set-$key" "../set-$key-files"; mkdir -p "../set-$key" "../set-$key-files"
    node --max-old-space-size=9000 "$here/set_dump.mjs" "$site" "$key" "$work/set-$key" "$days"; ./build "../set-$key" part.i4 "../set-$key-files" 0
    node --max-old-space-size=6000 "$here/set_site_files.mjs" "$work/set-$key-files" "$work/set-$key" "$site" "$key" "$days"; done
  node "$here/split_walks.mjs" "$site"                                  # the walks into files of their own
}
# Other programs than last time in this folder: what they made is made again (export, cut and marks stay).
state=$(cat "$here"/{build.cpp,packed.h,places.h,seeds.patch,part.mjs,compare_large.mjs,reference.c,wide_engine.py,tilesplit.py,site_files.mjs,set_dump.mjs,set_site_files.mjs,split_walks.mjs} "$here/../../web/regions.js" "$here/../../engine/engine.c" | sha256sum | cut -c1-16)
[ "$(cat "$work/state" 2>/dev/null)" = "$state" ] || { rm -f "$work"/done-{programs,files,compare,site,sets}; echo "$state" > "$work/state"; }
step programs programs; step export export_all; step cut cut_regions; step marks find_marks; step files write_files
if [ "${COMPARE_LAST:-}" = yes ]; then step site place_files; step sets sets_of_site; say "the files are in $site, not compared yet"; step compare compare
else step compare compare; step site place_files; step sets sets_of_site; fi
tail -n 1 "$work/site.log"; cat "$work/sets.log"; grep -h "other colour" "$work/compare.log"
