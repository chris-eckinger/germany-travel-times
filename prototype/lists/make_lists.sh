#!/usr/bin/env bash
# Makes the ready-made lists of the joined page in one command:
#   ./make_lists.sh <site folder> <folder of dump.mjs> <folder of build_regions.mjs> <work folder> <target folder> [kinds] [tickets] [lists]
#   kinds: weekday,friday,saturday,sunday   tickets: all,deutschlandticket   lists: numbers in lists.json, e.g. 0,4 (all of them when left out)
# The dump folder holds base and the kinds (with -ticket for the D-Ticket) of the same site; its meta.json names homeTiles, the number of German tiles.
# A view that is finished is not made again; other timetables, tiles, lists or programs need an empty target folder, which is checked.
# PROCESSES (4): how many run side by side. Room: 8 GB of memory and 6.5 GB in the work folder, emptied after every view.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); site=$(realpath "$1"); dump=$(realpath "$2"); regions=$(realpath "$3"); mkdir -p "$4" "$5"; work=$(realpath "$4"); target=$(realpath "$5")
kinds=${6:-weekday,friday,saturday,sunday}; tickets=${7:-all,deutschlandticket}; lists=${8:-}; processes=${PROCESSES:-4}; always=${ALWAYS_ON:-$here/../always-on}
state=$(cat "$regions/index.json" "$here"/{list_inputs.mjs,list_sums.c,region_list.c,region_list_encoder.h,pack_region_list.c} "$here/../../engine/engine.c" "$site"/{lists.json,manifest.json,countries.json} | sha256sum | cut -c1-16)
if [ -f "$target/state" ] && [ "$(cat "$target/state")" != "$state" ]; then echo "$target was made of other data or programs; empty it first"; exit 1; fi; echo "$state" > "$target/state"
clang -O3 -march=native -w -I"$always" -o "$work/list_sums" "$here/list_sums.c"; clang -O3 -march=native -ffp-contract=off -w -o "$work/pack_region_list" "$here/pack_region_list.c" -lm
clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin-memcpy -msimd128 -mbulk-memory -ffp-contract=off -w -Wl,--no-entry -Wl,--strip-all -o "$target/region_list.wasm" "$here/region_list.c"
node --max-old-space-size=6000 "$here/list_inputs.mjs" "$site" "$dump" "$regions" "$work/inputs"
[ -n "$lists" ] || lists=$(seq -s, 0 $(($(wc -l < "$work/inputs/lists.txt") - 1)))
for ticket in ${tickets//,/ }; do for kind in ${kinds//,/ }; do for direction in from to; do
  end=$([ "$ticket" = all ] && echo "" || echo -ticket); case $kind in weekday) days="weekday weekday weekday";; friday) days="weekday friday saturday";; saturday) days="friday saturday sunday";; sunday) days="saturday sunday weekday";; esac
  view="$direction-$kind-$ticket"; missing=""; for list in ${lists//,/ }; do [ -f "$target/$list-$view.json" ] || missing="$missing $list"; done; [ -n "$missing" ] || continue
  began=$SECONDS; rm -rf "$work/sums"; mkdir "$work/sums"; set -- $days
  "$work/list_sums" "$dump" "$work/inputs" "$work/sums" "$1$end" "$2$end" "$3$end" "$direction" "$processes" "$(echo $missing | tr ' ' ,)" 2> "$work/$view.log" || { tail -3 "$work/$view.log"; exit 1; }
  calculated=$((SECONDS - began))
  for list in $missing; do echo "$list"; done | xargs -P "$processes" -I{} bash -c 'd=$(node -e "const l=JSON.parse(require(\"fs\").readFileSync(process.argv[1]))[+process.argv[2]];console.log(JSON.stringify({mark:l.mark,name:l.name,view:process.argv[3],weightSum:l.places.reduce((s,p)=>s+p.weight,0),places:l.places.map(({identifierText,weight})=>({identifierText,weight}))}))" "$1/inputs/lists.json" {} "$4|$5|$6"); "$1/pack_region_list" "$1/inputs/$6" "$1/inputs" "$1/sums" {} "$4" "$d" "$3/{}-$4-$5-$6.bin" > "$3/{}-$4-$5-$6.json.new" && mv "$3/{}-$4-$5-$6.json.new" "$3/{}-$4-$5-$6.json"' _ "$work" "$dump" "$target" "$direction" "$kind" "$ticket"
  echo "$view: lists$missing, sums $calculated s, packing $((SECONDS - began - calculated)) s"
done; done; done
rm -rf "$work/sums"; node "$here/list_index.mjs" "$work/inputs" "$target"
