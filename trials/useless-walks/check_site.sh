#!/bin/bash
# How many values change when the useless walks are left out? Run after thin_site.sh, with a copy of the site from before:
#
#   trials/useless-walks/check_site.sh <site with full lists> <thinned site> <empty work folder> [<number of places, 6>]
#
# All countries on, then only some of them (CHOICES, separated by commas: stations that two files share are apart again when one is off). All connections:
# Monday-Thursday to the places, Sunday from them, every tile and hour. Two lines each:
#   "rule": every change takes the same time and the walk by way of a shared stop counts. Must say 0 differ, otherwise the script ends with an error.
#   "as it is": the engine as published. A few values differ where walking is at least as quick (see ideas/genetics-search.md, idea 5); none may be quicker.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); full=$(cd "$1" && pwd); thin=$(cd "$2" && pwd); work=$3; count=${4:-6}; mkdir -p "$work"; work=$(cd "$work" && pwd)
clang -O3 -msse4.1 -Wno-psabi -I"$here/../../engine" -I"$here" -o "$work/check" "$here/check.c" -lm
failed=0; IFS=, read -ra choices <<< "${CHOICES:-all,france,belgium,czechia netherlands,norway}"
for choice in "${choices[@]}"; do
  KINDS=weekday,saturday,sunday FINE=1 node --max-old-space-size=11000 "$here/export_choice.mjs" "$full" "$work/full" $choice > /dev/null
  FINE=1 node --max-old-space-size=9000 "$here/export_choice.mjs" "$thin" "$work/thin" $choice > /dev/null
  places=$(python3 -I -c "
import random, struct, sys
tiles = struct.unpack_from('<I', open(sys.argv[1], 'rb').read(200), 64 + 28)[0]; random.seed(23)
print(','.join(str(random.randrange(tiles)) for _ in range(int(sys.argv[2]))))" "$work/full/tiles.bin" "$count")
  echo "$choice: tiles $places"
  for run in "0 0" "3 1"; do
    rule=$(SAME_CHANGE=120 WALK_ON=1 "$work/check" "$work/full" $run "$work/thin" "$places" 2>/dev/null); echo "rule:     $rule"
    now=$("$work/check" "$work/full" $run "$work/thin" "$places" 2>/dev/null); echo "as it is: $now"
    [[ "$rule" == *" values 0 differ"* && "$now" == *" 0 are quicker"* ]] || failed=1
  done
done
if [ $failed = 1 ]; then echo "FAILED: the thinned lists do not give the same results"; exit 1; fi
echo "passed"
