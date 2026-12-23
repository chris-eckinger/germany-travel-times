#!/bin/bash
# Joins a finished country with finished neighbours, from their delivered packages alone. Germany need not be built.
#
#   countries/finland-baltics/join.sh <country> <its package> <neighbour>=<package> ...
#
# The neighbours must stand before the country in countries.json. A package is a country-data/<country> folder (built/, tiles/, land.geojson,
# border-strip.bin; the last two may lie in built/). Everything is unpacked anew into data/<name>/, so a newer package of a neighbour needs only
# the same command again. Written: data/<country>/link-<neighbour>/ and, for three countries or more, data/groups/. Afterwards the checks.
set -euo pipefail
cd "$(dirname "$0")/../.."
country=$1 package=$2; shift 2
data=data/$country; work=$data/work
unpack() {
  local name=$1 from=$2 extra
  rm -rf "data/$name/built" "data/$name/work" "data/$name/tiles" "data/$name"/link-*
  mkdir -p "data/$name/built" "data/$name/work" "data/$name/unpack"
  ln -sfn "$(realpath "$from/tiles")" "data/$name/unpack/tiles"
  for extra in border-strip.bin land.geojson; do
    if [ -e "$from/$extra" ]; then ln -sfn "$(realpath "$from/$extra")" "data/$name/unpack/$extra"; else ln -sfn "$(realpath "$from/built/$extra")" "data/$name/unpack/$extra"; fi
  done
  python3 -I prep/unpack_built.py "$from/built" "data/$name/built" | sed "s/^/$name /"
  python3 -I walking/unpack_country.py "data/$name/unpack" "data/$name/work"
  cp -L "data/$name/unpack/land.geojson" "data/$name/work/land.geojson"
  cp -rL "$from/tiles" "data/$name/tiles"
}
[ -z "$(ls data/groups 2>/dev/null)" ] || rm -r data/groups
names=(); jobs=()
for entry in "$country=$package" "$@"; do unpack "${entry%%=*}" "${entry#*=}" & jobs+=($!); done
for job in "${jobs[@]}"; do wait "$job"; done
for entry in "$@"; do names+=("${entry%%=*}"); done
outlines=""; for name in "${names[@]}" "$country"; do outlines=$outlines,$name=data/$name/work/land.geojson; done; outlines=${outlines#,}
files_of() {
  echo "data/$1/built/stations.raw.bin $data/built/stations.raw.bin $data/link-$1 $work/tiles_on_land data/$1/work/tiles_on_land/tiles.bin data/$1/work/walk/own $work/walk-$1 data/$1/work/land.geojson $data/tiles"
}
echo "== joining"
jobs=()
for name in "${names[@]}"; do
  python3 -I prep/link_countries.py "$name" "$country" "data/$name/built" "$data/built" - - "$outlines" "$data/link-$name" > "$work/link-output-$name.txt" & jobs+=($!)
done
for job in "${jobs[@]}"; do wait "$job"; done
for name in "${names[@]}"; do echo "$name: $(tail -1 "$work/link-output-$name.txt")"; done
echo "== walking"
graphs=$(printf ',data/%s/work/walk_graph' "${names[@]}")
python3 -I walking/merge_walk_graphs.py "$work/walk_graph" "${graphs#,}" 0.35 "$work/joint_graph"
for name in "${names[@]}"; do
  mkdir -p "$work/walk-$name"; ln -sfn "$(realpath "$work/walk/own")" "$work/walk-$name/own"
  python3 -I walking/link_walking.py prepare $(files_of "$name")
  walking/target/release/build_walking_tables "$work/joint_graph" "$work/walk-$name/joint_tiles.bin" "$work/walk-$name/joint_stations.bin" "$work/walk-$name/joint"
  python3 -I walking/link_walking.py finish $(files_of "$name")
done
echo "== checks"
if [ "${#names[@]}" -gt 1 ]; then python3 -I prep/link_groups.py data/groups "${names[@]}" "$country"; fi
python3 -I checks/countries_lost.py "${names[@]}" "$country"
